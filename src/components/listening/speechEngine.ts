import { playClip, prepareCloudClips, stopCloudClip } from './cloudTts'
import {
  PAUSES,
  SPEAKER_VOICES,
  VOICES,
  type VoiceGender,
  type VoiceProfile,
  type VoiceRole,
} from './voices'

export interface ScriptTurn {
  /** Spoken text only — never prefixed with speaker/role. */
  text: string
  role: VoiceRole
  /** Stable speaker slot so the same person keeps one voice across lines. */
  slot: string
}

interface CastVoice {
  voice: SpeechSynthesisVoice | null
  profile: VoiceProfile
  rate: number
  pitch: number
}

/** Chrome's network voices stop after ~15 s per utterance, so long lines are split. */
const MAX_CHUNK_CHARS = 180
/** `/api/tts` accepts up to 600 characters per request. */
const MAX_CLOUD_CHUNK_CHARS = 450

const FEMALE_NAME =
  /\b(female|woman|girl|zira|aria|jenny|michelle|emma|ava|ashley|cora|elizabeth|jane|nancy|sara|amber|monica|libby|sonia|maisie|mia|hollie|bella|abbie|natasha|annette|clara|emily|molly|neerja|leah|luna|samantha|allison|susan|karen|moira|tessa|fiona|victoria|serena|kate|catherine|hazel|heather|linda|veena|joanna|kendra|kimberly|salli|ivy|olivia|amy|nicole|zoe)/i
const MALE_NAME =
  /\b(male|guy|davis|christopher|eric|roger|steffan|andrew|brian|jason|tony|brandon|jacob|kai|ryan|thomas|william|liam|connor|mitchell|prabhat|alex|aaron|daniel|david|mark|george|fred|tom|oliver|arthur|rishi|matthew|joey|justin|russell|james|richard|nathan|evan|gordon|lee)/i
const NOVELTY_VOICE =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|kathy|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|fred)\b/i
/** Child voices (Edge "Ana", "Maisie") sound wrong for campus speakers. */
const CHILD_VOICE = /\b(ana|maisie)\b/i
/** Voices worth waiting for; Edge adds its online Natural voices after the local SAPI ones. */
const HIGH_QUALITY_VOICE = /natural|neural|online|google|premium|enhanced/i

function hasSpeech(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function abortError(): DOMException {
  return new DOMException('Aborted', 'AbortError')
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError())
      return
    }
    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(id)
      reject(abortError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/** Set after one full wait, so browsers that only ship robotic voices don't wait every time. */
let waitedForVoices = false

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!hasSpeech()) return Promise.resolve([])
  const synth = window.speechSynthesis
  const existing = synth.getVoices()
  const ready = (voices: readonly SpeechSynthesisVoice[]) =>
    voices.some((voice) => HIGH_QUALITY_VOICE.test(voice.name))
  if (ready(existing) || (waitedForVoices && existing.length > 0)) {
    return Promise.resolve(existing)
  }
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer)
      synth.removeEventListener('voiceschanged', onChange)
      waitedForVoices = true
      resolve(synth.getVoices())
    }
    const onChange = () => {
      if (ready(synth.getVoices())) finish()
    }
    const timer = window.setTimeout(finish, existing.length > 0 ? 1000 : 2000)
    synth.addEventListener('voiceschanged', onChange)
  })
}

export function inferVoiceGender(voice: SpeechSynthesisVoice): VoiceGender | 'unknown' {
  const name = voice.name
  if (/google us english/i.test(name)) return 'female'
  if (FEMALE_NAME.test(name)) return 'female'
  if (MALE_NAME.test(name)) return 'male'
  return 'unknown'
}

/** Neural / network voices first; legacy SAPI "Desktop" voices are the robotic ones. */
function voiceQuality(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase()
  if (NOVELTY_VOICE.test(name)) return -100
  if (CHILD_VOICE.test(name)) return -60
  if (/natural|neural/.test(name)) return 50
  if (/premium|enhanced|siri/.test(name)) return 40
  if (name.startsWith('google')) return 30
  if (/espeak|festival|pico/.test(name)) return -20
  if (/^microsoft (david|zira|mark|hazel|george|susan)\b|desktop/.test(name)) return 0
  return voice.localService ? 10 : 20
}

function langScore(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase().replace('_', '-')
  if (lang.startsWith('en-us')) return 8
  if (lang.startsWith('en-gb')) return 6
  if (/^en-(au|ca|ie|nz)/.test(lang)) return 4
  return 1
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function preferredScore(voice: SpeechSynthesisVoice, preferred: readonly string[]): number {
  const index = preferred.findIndex((name) =>
    new RegExp(`\\b${escapeRegExp(name)}`, 'i').test(voice.name),
  )
  return index < 0 ? 0 : Math.max(6, 24 - index * 2)
}

function scoreVoice(voice: SpeechSynthesisVoice, profile: VoiceProfile): number {
  let score = voiceQuality(voice) + langScore(voice) + preferredScore(voice, profile.preferred)
  if (profile.gender !== 'any') {
    const gender = inferVoiceGender(voice)
    if (gender === profile.gender) score += 30
    else if (gender === 'unknown') score -= 5
    else score -= 40
  }
  return score
}

function rankVoices(
  voices: readonly SpeechSynthesisVoice[],
  profile: VoiceProfile,
): SpeechSynthesisVoice[] {
  return voices
    .filter((voice) => voice.lang.toLowerCase().startsWith('en'))
    .map((voice) => ({ voice, score: scoreVoice(voice, profile) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.voice)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * One distinct voice per speaker slot. Dialogue speakers are cast before the narrator
 * so they get the best voices; the narrator takes the best remaining one.
 * If the device has fewer voices than speakers, pitch/rate shifts keep them apart.
 */
function castVoices(
  turns: readonly ScriptTurn[],
  voices: readonly SpeechSynthesisVoice[],
): Map<string, CastVoice> {
  const slots: { slot: string; role: VoiceRole }[] = []
  for (const turn of turns) {
    if (!slots.some((entry) => entry.slot === turn.slot)) {
      slots.push({ slot: turn.slot, role: turn.role })
    }
  }
  slots.sort((a, b) => Number(a.role === 'narrator') - Number(b.role === 'narrator'))

  const used = new Map<string, number>()
  const cast = new Map<string, CastVoice>()
  for (const { slot, role } of slots) {
    const profile = VOICES[role]
    const ranked = rankVoices(voices, profile)
    const voice = ranked.find((candidate) => !used.has(candidate.voiceURI)) ?? ranked[0] ?? null
    // No English voice installed (e.g. Windows with only Russian SAPI voices): every slot
    // shares the browser default, so pitch is the only thing left to tell speakers apart.
    const usedKey = voice?.voiceURI ?? '__browser_default'
    const timesUsed = used.get(usedKey) ?? 0
    used.set(usedKey, timesUsed + 1)

    let pitch = profile.pitch
    let rate = profile.rate
    const actual = voice ? inferVoiceGender(voice) : 'unknown'
    if (profile.gender !== 'any' && actual !== profile.gender && (actual !== 'unknown' || !voice)) {
      pitch += profile.gender === 'male' ? -0.25 : 0.25
    }
    if (timesUsed > 0) {
      pitch += timesUsed % 2 === 1 ? -0.18 : 0.18
      rate += timesUsed % 2 === 1 ? -0.04 : 0.03
    }
    cast.set(slot, { voice, profile, pitch: clamp(pitch, 0.5, 1.6), rate: clamp(rate, 0.7, 1) })
  }
  return cast
}

function splitIntoChunks(text: string, maxChars = MAX_CHUNK_CHARS): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [text]
  const chunks: string[] = []
  let current = ''
  for (const sentence of sentences) {
    if (current && (current + sentence).length > maxChars) {
      chunks.push(current.trim())
      current = ''
    }
    current += sentence
  }
  if (current.trim()) chunks.push(current.trim())
  return chunks
}

type ChunkResult = 'ok' | 'failed'

function speakChunk(text: string, cast: CastVoice, signal?: AbortSignal): Promise<ChunkResult> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError())
      return
    }
    const utter = new SpeechSynthesisUtterance(text)
    if (cast.voice) utter.voice = cast.voice
    utter.lang = cast.voice?.lang || 'en-US'
    utter.rate = cast.rate
    utter.pitch = cast.pitch

    const words = text.split(/\s+/).length
    const safetyMs = (words / (150 * cast.rate)) * 60_000 * 1.8 + 4000
    let settled = false
    const done = (fn: () => void) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      fn()
    }
    const onAbort = () =>
      done(() => {
        window.speechSynthesis.cancel()
        reject(abortError())
      })
    const timer = window.setTimeout(() => done(() => resolve('ok')), safetyMs)
    signal?.addEventListener('abort', onAbort, { once: true })
    utter.onend = () => done(() => resolve('ok'))
    utter.onerror = (event) =>
      done(() => {
        if (event.error === 'not-allowed') reject(new Error('speech-not-allowed'))
        else if (event.error === 'interrupted' || event.error === 'canceled') resolve('ok')
        else resolve('failed')
      })
    window.speechSynthesis.speak(utter)
  })
}

function pauseBetween(current: ScriptTurn, next: ScriptTurn): number {
  if (current.slot === next.slot) return PAUSES.sameSpeakerMs
  if (current.role === 'narrator' || next.role === 'narrator') return PAUSES.afterNarratorMs
  return PAUSES.speakerChangeMs
}

/** Cloud voices (see `api/_lib/ttsVoices.ts`); false when `/api/tts` is unavailable. */
async function playWithCloudVoices(
  lines: readonly ScriptTurn[],
  signal?: AbortSignal,
): Promise<boolean> {
  const segments = lines.flatMap((line, lineIndex) =>
    splitIntoChunks(line.text.trim(), MAX_CLOUD_CHUNK_CHARS).map((text) => ({
      ...line,
      text,
      lineIndex,
    })),
  )
  const clips = await prepareCloudClips(segments, signal)
  if (!clips) return false

  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i]!
    await playClip(clips[i]!, signal)
    const next = segments[i + 1]
    if (next && next.lineIndex !== segment.lineIndex) {
      await wait(pauseBetween(lines[segment.lineIndex]!, lines[next.lineIndex]!), signal)
    }
  }
  return true
}

async function playWithBrowserVoices(
  lines: readonly ScriptTurn[],
  signal?: AbortSignal,
): Promise<void> {
  if (!hasSpeech()) {
    for (const line of lines) {
      await wait(Math.max(1500, line.text.split(/\s+/).length * 420), signal)
    }
    return
  }

  window.speechSynthesis.cancel()
  const voices = await loadVoices()
  await wait(60, signal)

  let cast = castVoices(lines, voices)
  let usingLocalOnly = false
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!
    for (const chunk of splitIntoChunks(line.text.trim())) {
      const slotCast = cast.get(line.slot)!
      const result = await speakChunk(chunk, slotCast, signal)
      if (result === 'failed' && !usingLocalOnly && slotCast.voice && !slotCast.voice.localService) {
        // Network voices failing usually means all of them will: recast everyone on
        // local voices so speakers stay distinct instead of collapsing onto one.
        usingLocalOnly = true
        cast = castVoices(lines, voices.filter((voice) => voice.localService))
        await speakChunk(chunk, cast.get(line.slot)!, signal)
      }
    }
    const next = lines[i + 1]
    if (next) await wait(pauseBetween(line, next), signal)
  }
}

/**
 * Plays a multi-speaker script with one distinct voice per speaker slot and
 * natural pauses at speaker changes. Prefers cloud neural voices from `/api/tts`
 * and falls back to the browser's speechSynthesis. Rejects with
 * `speech-not-allowed` when the browser needs a user gesture first.
 */
export async function playScript(turns: readonly ScriptTurn[], signal?: AbortSignal): Promise<void> {
  const lines = turns.filter((turn) => turn.text.trim())
  if (lines.length === 0) return
  if (await playWithCloudVoices(lines, signal)) return
  await playWithBrowserVoices(lines, signal)
}

export function cancelScript(): void {
  stopCloudClip()
  if (hasSpeech()) window.speechSynthesis.cancel()
}

const LABEL_PATTERN = new RegExp(
  `(?:^|\\s)(${Object.keys(SPEAKER_VOICES)
    .map((label) => label[0]!.toUpperCase() + label.slice(1))
    .join('|')}):\\s+`,
  'g',
)

/**
 * Turns "Woman: … Man: …" mock text into voiced turns, dropping the labels so they
 * are never read aloud. Unlabelled text becomes one turn in `fallbackRole`.
 */
export function scriptFromLabeledText(text: string, fallbackRole: VoiceRole): ScriptTurn[] {
  const trimmed = text.trim()
  const matches = [...trimmed.matchAll(LABEL_PATTERN)]
  if (matches.length === 0 || matches[0]!.index !== 0) {
    return [{ text: trimmed, role: fallbackRole, slot: 'solo' }]
  }
  return matches.map((match, i) => {
    const label = match[1]!.toLowerCase()
    const start = match.index! + match[0].length
    const end = matches[i + 1]?.index ?? trimmed.length
    return {
      text: trimmed.slice(start, end).trim(),
      role: SPEAKER_VOICES[label] ?? fallbackRole,
      slot: label,
    }
  })
}
