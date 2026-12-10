import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../_lib/auth.js'
import { rejectIfLimited } from '../_lib/rateLimit.js'
import { synthesize, ttsProvider } from '../_lib/tts.js'
import { isTtsRole } from '../_lib/ttsVoices.js'

const MAX_TEXT_CHARS = 600

function queryValue(req: VercelRequest, key: string): string {
  const value = req.query[key]
  return (Array.isArray(value) ? value[0] : value)?.toString() ?? ''
}

/**
 * GET /api/tts?role=female_adult&variant=0&text=… → one spoken line (mp3 or wav).
 * GET keeps responses CDN/browser-cacheable, so each line is synthesized once.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  if (await rejectIfLimited(req, res, 'tts', 80, 10 * 60 * 1000)) return

  const provider = ttsProvider()
  if (!provider) return res.status(501).json({ error: 'Cloud TTS is not configured' })

  const role = queryValue(req, 'role')
  const variant = Number.parseInt(queryValue(req, 'variant') || '0', 10)
  const text = queryValue(req, 'text').replace(/\s+/g, ' ').trim()
  if (!isTtsRole(role)) return res.status(400).json({ error: 'Unknown role' })
  if (!Number.isFinite(variant) || variant < 0 || variant > 8) {
    return res.status(400).json({ error: 'Invalid variant' })
  }
  if (!text || text.length > MAX_TEXT_CHARS) {
    return res.status(400).json({ error: `Text must be 1–${MAX_TEXT_CHARS} characters` })
  }

  try {
    const audio = await synthesize(provider, role, variant, text)
    res.setHeader('Content-Type', audio.contentType)
    res.setHeader('Content-Length', String(audio.buffer.length))
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    return res.status(200).end(audio.buffer)
  } catch (err) {
    console.error('[tts]', provider, err instanceof Error ? err.message : err)
    return res.status(502).json({ error: 'TTS provider failed' })
  }
}
