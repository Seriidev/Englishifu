/**
 * NVIDIA hosted ASR (build.nvidia.com / NVCF) over the HTTP `/v1/audio/transcriptions` API.
 * Model ids: https://build.nvidia.com/nvidia/parakeet-ctc-1_1b-asr/api
 */

interface AsrModel {
  name: string
  functionId: string
  language: string
}

/** Tried in order; the TDT model only serves European locales such as en-GB. */
const DEFAULT_MODELS: readonly AsrModel[] = [
  {
    name: 'parakeet-ctc-1.1b-asr',
    functionId: '1598d209-5e27-4d3c-8079-4751568b1081',
    language: 'en-US',
  },
  {
    name: 'parakeet-tdt-0.6b',
    functionId: '2b940e91-a70e-4483-a958-d50408b96589',
    language: 'en-GB',
  },
]

const REQUEST_TIMEOUT_MS = 45_000

export type AsrErrorCode =
  | 'not_configured'
  | 'invalid_key'
  | 'rate_limited'
  | 'bad_audio'
  | 'timeout'
  | 'upstream'

export class AsrError extends Error {
  readonly code: AsrErrorCode
  readonly status: number

  constructor(code: AsrErrorCode, message: string, status = 502) {
    super(message)
    this.name = 'AsrError'
    this.code = code
    this.status = status
  }
}

export interface AsrResult {
  text: string
  durationSec: number | null
  model: string
}

export interface TranscribeOptions {
  filename?: string
  mimeType?: string
}

export function nvidiaApiKey(): string | undefined {
  return process.env.NVIDIA_API_KEY?.trim() || undefined
}

function models(): AsrModel[] {
  const functionId = process.env.NVIDIA_ASR_FUNCTION_ID?.trim()
  if (!functionId) return [...DEFAULT_MODELS]
  return [
    {
      name: `nvcf:${functionId}`,
      functionId,
      language: process.env.NVIDIA_ASR_LANGUAGE?.trim() || 'en-US',
    },
  ]
}

function toBlob(audio: Buffer | Blob, mimeType: string): Blob {
  if (audio instanceof Blob) return audio
  return new Blob([new Uint8Array(audio)], { type: mimeType })
}

function errorDetail(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { detail?: unknown; error?: unknown; title?: unknown }
    const detail = parsed.detail ?? parsed.error ?? parsed.title
    if (typeof detail === 'string') return detail
    if (detail) return JSON.stringify(detail)
  } catch {
    /* not JSON */
  }
  return raw.slice(0, 200) || 'request failed'
}

async function callModel(model: AsrModel, apiKey: string, file: Blob, filename: string): Promise<AsrResult> {
  const form = new FormData()
  form.append('language', model.language)
  form.append('file', file, filename)

  let res: Response
  try {
    res = await fetch(
      `https://${model.functionId}.invocation.api.nvcf.nvidia.com/v1/audio/transcriptions`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
        body: form,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    )
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new AsrError('timeout', 'Speech recognition timed out', 504)
    }
    const cause = err instanceof Error && err.cause instanceof Error ? ` (${err.cause.message})` : ''
    throw new AsrError('upstream', `NVIDIA ASR unreachable: ${err instanceof Error ? err.message : err}${cause}`)
  }

  const raw = await res.text()
  if (res.status === 401 || res.status === 403) {
    throw new AsrError('invalid_key', 'NVIDIA_API_KEY was rejected', 502)
  }
  if (res.status === 429) {
    throw new AsrError('rate_limited', 'NVIDIA ASR rate limit reached', 429)
  }
  const undecodable = /audio decoder|could not detect encoding|unsupported (audio|encoding)/i.test(raw)
  if (undecodable || res.status === 400 || res.status === 413 || res.status === 415 || res.status === 422) {
    throw new AsrError('bad_audio', `NVIDIA ASR rejected the audio: ${errorDetail(raw)}`, 400)
  }
  if (!res.ok) {
    throw new AsrError('upstream', `NVIDIA ASR ${res.status}: ${errorDetail(raw)}`)
  }

  let payload: { text?: unknown; usage?: { seconds?: unknown } }
  try {
    payload = JSON.parse(raw) as typeof payload
  } catch {
    throw new AsrError('upstream', 'NVIDIA ASR returned a non-JSON response')
  }
  const seconds = Number(payload.usage?.seconds)
  return {
    text: typeof payload.text === 'string' ? payload.text.replace(/\s+/g, ' ').trim() : '',
    durationSec: Number.isFinite(seconds) ? seconds : null,
    model: model.name,
  }
}

/**
 * Transcribes English speech. Best accepted input is 16-bit mono WAV (the Speaking UI
 * converts recordings before upload); OGG/Opus also works. Falls back to the next
 * model on upstream failures, but not on bad keys or bad audio.
 */
export async function transcribeWithNvidia(
  audio: Buffer | Blob,
  options: TranscribeOptions = {},
): Promise<AsrResult> {
  const apiKey = nvidiaApiKey()
  if (!apiKey) throw new AsrError('not_configured', 'NVIDIA_API_KEY is not configured', 503)

  const file = toBlob(audio, options.mimeType || 'audio/wav')
  const filename = options.filename || 'recording.wav'
  let lastError: AsrError | null = null
  for (const model of models()) {
    // NVCF connects sometimes time out on flaky routes; a fresh connection usually works.
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        return await callModel(model, apiKey, file, filename)
      } catch (err) {
        if (!(err instanceof AsrError)) throw err
        if (err.code === 'invalid_key' || err.code === 'bad_audio') throw err
        lastError = err
        const retry = attempt === 1 && err.message.includes('unreachable')
        console.warn(`[asr] ${model.name} failed (${err.message}); ${retry ? 'retrying' : 'trying next model'}`)
        if (!retry) break
      }
    }
  }
  throw lastError ?? new AsrError('upstream', 'NVIDIA ASR failed')
}
