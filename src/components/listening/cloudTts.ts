import type { ScriptTurn } from './speechEngine'

/** Parallel requests while preparing a script (keeps provider rate limits happy). */
const CONCURRENCY = 3
/** Give up on cloud audio and use browser voices if a script takes longer to prepare. */
const PREPARE_TIMEOUT_MS = 25_000
/** Object URLs kept for replay; older ones are revoked. */
const MAX_CACHED_CLIPS = 80

const clipCache = new Map<string, Promise<string>>()
let cloudUnavailable = false
let currentAudio: HTMLAudioElement | null = null

function abortError(): DOMException {
  return new DOMException('Aborted', 'AbortError')
}

function evictOldClips(): void {
  while (clipCache.size > MAX_CACHED_CLIPS) {
    const oldest = clipCache.keys().next().value
    if (oldest === undefined) return
    const url = clipCache.get(oldest)
    clipCache.delete(oldest)
    void url?.then((u) => URL.revokeObjectURL(u)).catch(() => {})
  }
}

async function fetchClip(text: string, role: string, variant: number): Promise<string> {
  const params = new URLSearchParams({ role, variant: String(variant), text })
  const res = await fetch(`/api/tts?${params}`)
  const type = res.headers.get('content-type') ?? ''
  // 501 = no provider configured; HTML = frontend-only deploy without the API.
  if (res.status === 501 || res.status === 404 || (res.ok && !type.startsWith('audio/'))) {
    cloudUnavailable = true
  }
  if (!res.ok || !type.startsWith('audio/')) throw new Error(`tts ${res.status}`)
  return URL.createObjectURL(await res.blob())
}

/** Shared across callers, so it is never tied to one caller's abort signal. */
function clip(text: string, role: string, variant: number): Promise<string> {
  const key = `${role}|${variant}|${text}`
  const cached = clipCache.get(key)
  if (cached) return cached
  const pending = fetchClip(text, role, variant)
  clipCache.set(key, pending)
  pending.catch(() => clipCache.delete(key))
  evictOldClips()
  return pending
}

function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(abortError())
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError())
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort))
  })
}

/**
 * Speakers sharing a role get successive variants, so two "male_adult" coworkers
 * still use two different cloud voices.
 */
function variantsBySlot(lines: readonly ScriptTurn[]): Map<string, number> {
  const variants = new Map<string, number>()
  const perRole = new Map<string, number>()
  for (const line of lines) {
    if (variants.has(line.slot)) continue
    const next = perRole.get(line.role) ?? 0
    variants.set(line.slot, next)
    perRole.set(line.role, next + 1)
  }
  return variants
}

/**
 * Fetches every line before playback starts. Returns null (→ browser voices) unless all
 * clips succeed, so one script never mixes cloud and browser voices.
 */
export async function prepareCloudClips(
  lines: readonly ScriptTurn[],
  signal?: AbortSignal,
): Promise<string[] | null> {
  if (cloudUnavailable || typeof fetch === 'undefined') return null
  if (signal?.aborted) throw abortError()

  const controller = new AbortController()
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort, { once: true })
  const timer = window.setTimeout(() => controller.abort(), PREPARE_TIMEOUT_MS)
  const variants = variantsBySlot(lines)
  const urls: string[] = new Array(lines.length)
  let nextIndex = 0

  const worker = async () => {
    while (nextIndex < lines.length) {
      const index = nextIndex
      nextIndex += 1
      const line = lines[index]!
      urls[index] = await untilAborted(
        clip(line.text.trim(), line.role, variants.get(line.slot) ?? 0),
        controller.signal,
      )
    }
  }

  try {
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, lines.length) }, worker))
    return urls
  } catch {
    controller.abort()
    if (signal?.aborted) throw abortError()
    return null
  } finally {
    window.clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/** Plays one prepared clip; rejects with `speech-not-allowed` when autoplay is blocked. */
export function playClip(url: string, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError())
      return
    }
    const audio = new Audio(url)
    currentAudio = audio
    const finish = (fn: () => void) => {
      audio.onended = null
      audio.onerror = null
      signal?.removeEventListener('abort', onAbort)
      if (currentAudio === audio) currentAudio = null
      fn()
    }
    const onAbort = () =>
      finish(() => {
        audio.pause()
        reject(abortError())
      })
    signal?.addEventListener('abort', onAbort, { once: true })
    audio.onended = () => finish(resolve)
    audio.onerror = () => finish(resolve)
    audio.play().catch((err: unknown) =>
      finish(() =>
        reject(
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? new Error('speech-not-allowed')
            : err,
        ),
      ),
    )
  })
}

export function stopCloudClip(): void {
  currentAudio?.pause()
  currentAudio = null
}
