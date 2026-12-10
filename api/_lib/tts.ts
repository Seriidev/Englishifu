import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  ROLE_RATE,
  SPEECH_STYLE,
  voiceFor,
  type TtsProvider,
  type TtsRole,
} from './ttsVoices.js'

export interface TtsAudio {
  buffer: Buffer
  contentType: string
}

const CACHE_VERSION = 'v1'
const MAX_MEMORY_CLIPS = 200
const memoryCache = new Map<string, TtsAudio>()

/** After a provider error (429 quota etc.), uncached lines fail fast for this long. */
const PROVIDER_COOLDOWN_MS = 60_000
let providerCooldownUntil = 0

/**
 * `TTS_PROVIDER` wins (`browser` disables cloud TTS); otherwise the first provider
 * with credentials. Gemini's free TTS quota is only a few requests per minute, so it is
 * auto-picked only with a dedicated `GEMINI_TTS_API_KEY`; `TTS_PROVIDER=gemini` also
 * reuses the scoring keys.
 */
export function ttsProvider(): TtsProvider | null {
  const forced = process.env.TTS_PROVIDER?.trim().toLowerCase()
  if (forced === 'browser' || forced === 'none') return null
  if (forced === 'azure' || forced === 'openai' || forced === 'gemini') return forced
  if (azureKey()) return 'azure'
  if (openAiKey()) return 'openai'
  if (process.env.GEMINI_TTS_API_KEY?.trim()) return 'gemini'
  return null
}

function azureKey(): string | undefined {
  return process.env.AZURE_SPEECH_KEY?.trim() || undefined
}

function openAiKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || undefined
}

function geminiTtsKey(): string | undefined {
  return (
    process.env.GEMINI_TTS_API_KEY?.trim() ||
    process.env.GEMINI_SPEAKING_API_KEY?.trim() ||
    process.env.GEMINI_WRITING_API_KEY?.trim() ||
    undefined
  )
}

function cacheDir(): string {
  return process.env.VERCEL
    ? path.join(os.tmpdir(), 'englishcore-tts')
    : path.join(process.cwd(), '.cache', 'tts')
}

function extFor(contentType: string): string {
  return contentType === 'audio/wav' ? 'wav' : 'mp3'
}

async function readDiskCache(key: string): Promise<TtsAudio | null> {
  for (const contentType of ['audio/mpeg', 'audio/wav']) {
    try {
      const buffer = await fs.readFile(path.join(cacheDir(), `${key}.${extFor(contentType)}`))
      return { buffer, contentType }
    } catch {
      /* not cached in this format */
    }
  }
  return null
}

async function writeDiskCache(key: string, audio: TtsAudio): Promise<void> {
  try {
    await fs.mkdir(cacheDir(), { recursive: true })
    await fs.writeFile(path.join(cacheDir(), `${key}.${extFor(audio.contentType)}`), audio.buffer)
  } catch (err) {
    console.warn('[tts] cache write failed:', err instanceof Error ? err.message : err)
  }
}

function remember(key: string, audio: TtsAudio): void {
  memoryCache.delete(key)
  memoryCache.set(key, audio)
  if (memoryCache.size > MAX_MEMORY_CLIPS) {
    const oldest = memoryCache.keys().next().value
    if (oldest) memoryCache.delete(oldest)
  }
}

/** Synthesizes one line, served from memory/disk cache when the same voice already read it. */
export async function synthesize(
  provider: TtsProvider,
  role: TtsRole,
  variant: number,
  text: string,
): Promise<TtsAudio> {
  const voice = voiceFor(provider, role, variant)
  const rate = ROLE_RATE[role]
  const key = crypto
    .createHash('sha256')
    .update([CACHE_VERSION, provider, voice, rate, text].join('|'))
    .digest('hex')

  const hit = memoryCache.get(key) ?? (await readDiskCache(key))
  if (hit) {
    remember(key, hit)
    return hit
  }

  if (Date.now() < providerCooldownUntil) throw new Error(`${provider} TTS is cooling down`)
  let audio: TtsAudio
  try {
    audio =
      provider === 'azure'
        ? await synthesizeAzure(voice, rate, text)
        : provider === 'openai'
          ? await synthesizeOpenAi(voice, text)
          : await synthesizeGemini(voice, text)
  } catch (err) {
    providerCooldownUntil = Date.now() + PROVIDER_COOLDOWN_MS
    throw err
  }
  remember(key, audio)
  await writeDiskCache(key, audio)
  return audio
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

async function synthesizeAzure(voice: string, rate: number, text: string): Promise<TtsAudio> {
  const key = azureKey()
  const region = process.env.AZURE_SPEECH_REGION?.trim()
  if (!key || !region) throw new Error('AZURE_SPEECH_KEY / AZURE_SPEECH_REGION not set')
  const percent = Math.round((rate - 1) * 100)
  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">` +
    `<voice name="${voice}"><prosody rate="${percent}%">${escapeXml(text)}</prosody></voice></speak>`
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
      'User-Agent': 'englishcore',
    },
    body: ssml,
  })
  if (!res.ok) throw new Error(`Azure TTS ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return { buffer: Buffer.from(await res.arrayBuffer()), contentType: 'audio/mpeg' }
}

async function synthesizeOpenAi(voice: string, text: string): Promise<TtsAudio> {
  const key = openAiKey()
  if (!key) throw new Error('OPENAI_API_KEY not set')
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL?.trim() || 'gpt-4o-mini-tts',
      voice,
      input: text,
      instructions: SPEECH_STYLE,
      response_format: 'mp3',
    }),
  })
  if (!res.ok) throw new Error(`OpenAI TTS ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return { buffer: Buffer.from(await res.arrayBuffer()), contentType: 'audio/mpeg' }
}

/** Gemini returns raw 16-bit PCM; browsers need a WAV header to play it. */
function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

async function synthesizeGemini(voice: string, text: string): Promise<TtsAudio> {
  const key = geminiTtsKey()
  if (!key) throw new Error('No Gemini key for TTS')
  const model = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-2.5-flash-preview-tts'
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${SPEECH_STYLE} Say: ${text}` }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
        },
      }),
    },
  )
  const raw = await res.text()
  if (!res.ok) throw new Error(`Gemini TTS ${res.status}: ${raw.slice(0, 200)}`)
  const payload = JSON.parse(raw) as {
    candidates?: Array<{
      content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> }
    }>
  }
  const inline = payload.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData
  if (!inline?.data) throw new Error('Gemini TTS returned no audio')
  const sampleRate = Number(/rate=(\d+)/.exec(inline.mimeType ?? '')?.[1]) || 24000
  return { buffer: pcmToWav(Buffer.from(inline.data, 'base64'), sampleRate), contentType: 'audio/wav' }
}
