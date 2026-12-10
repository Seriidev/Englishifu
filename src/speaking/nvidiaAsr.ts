import { recordingToWav } from './audioToWav'

export type TranscriptionErrorCode =
  | 'not_configured'
  | 'invalid_key'
  | 'rate_limited'
  | 'bad_audio'
  | 'timeout'
  | 'network'
  | 'upstream'

export class TranscriptionError extends Error {
  readonly code: TranscriptionErrorCode

  constructor(code: TranscriptionErrorCode, message: string) {
    super(message)
    this.name = 'TranscriptionError'
    this.code = code
  }
}

export interface Transcription {
  transcript: string
  durationSec: number | null
  model: string
}

const USER_MESSAGES: Record<TranscriptionErrorCode, string> = {
  not_configured: 'Speech recognition is not set up on the server yet.',
  invalid_key: 'Speech recognition is misconfigured (API key rejected).',
  rate_limited: 'Speech recognition is busy right now. Try again in a minute.',
  bad_audio: 'The recording could not be processed. Check your microphone and try again.',
  timeout: 'Speech recognition took too long. Try again.',
  network: 'Could not reach the server. Check your connection.',
  upstream: 'Speech recognition is temporarily unavailable.',
}

export function transcriptionErrorMessage(err: unknown): string {
  return err instanceof TranscriptionError ? USER_MESSAGES[err.code] : USER_MESSAGES.upstream
}

const KNOWN_CODES = new Set<string>(Object.keys(USER_MESSAGES))

async function requestTranscription(blob: Blob): Promise<Transcription> {
  let upload = blob
  let filename = 'recording.wav'
  try {
    upload = await recordingToWav(blob)
  } catch {
    // Server still tries the original container (works for OGG/Opus).
    filename = blob.type.includes('ogg') ? 'recording.ogg' : 'recording.webm'
  }

  const form = new FormData()
  form.append('audio', upload, filename)

  let res: Response
  try {
    res = await fetch('/api/transcribe', { method: 'POST', body: form })
  } catch {
    throw new TranscriptionError('network', 'Network error')
  }

  const data = (await res.json().catch(() => ({}))) as {
    transcript?: unknown
    durationSec?: unknown
    model?: unknown
    error?: unknown
    code?: unknown
  }
  if (!res.ok) {
    const code =
      typeof data.code === 'string' && KNOWN_CODES.has(data.code)
        ? (data.code as TranscriptionErrorCode)
        : 'upstream'
    throw new TranscriptionError(code, typeof data.error === 'string' ? data.error : `HTTP ${res.status}`)
  }
  return {
    transcript: typeof data.transcript === 'string' ? data.transcript : '',
    durationSec: typeof data.durationSec === 'number' ? data.durationSec : null,
    model: typeof data.model === 'string' ? data.model : 'nvidia',
  }
}

const pending = new WeakMap<Blob, Promise<Transcription>>()

/**
 * Transcribes a Speaking recording with NVIDIA ASR via `/api/transcribe`.
 * Calls with the same Blob share one request, so it can be started right after
 * recording and awaited later on the results screen.
 */
export function transcribeRecording(blob: Blob): Promise<Transcription> {
  const existing = pending.get(blob)
  if (existing) return existing
  const request = requestTranscription(blob)
  pending.set(blob, request)
  request.catch(() => pending.delete(blob))
  return request
}
