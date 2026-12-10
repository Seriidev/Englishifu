import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql } from './db.js'

type Bucket = { count: number; resetAt: number }

const memory = new Map<string, Bucket>()

export function clientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',')[0]?.trim() || 'unknown'
  }
  return req.socket?.remoteAddress || 'unknown'
}

function memoryAllow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  if (memory.size > 5000) {
    for (const [name, bucket] of memory) {
      if (bucket.resetAt <= now) memory.delete(name)
    }
  }
  const bucket = memory.get(key)
  if (!bucket || bucket.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (bucket.count >= limit) return false
  bucket.count += 1
  return true
}

/** True when the caller is still inside the shared database window. */
export async function allowLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const windowStart = new Date(
    Math.floor(Date.now() / windowMs) * windowMs,
  ).toISOString()
  try {
    const { rows } = await sql`
      INSERT INTO request_limits (bucket_key, window_start, hits)
      VALUES (${key}, ${windowStart}::timestamptz, 1)
      ON CONFLICT (bucket_key, window_start)
      DO UPDATE SET hits = request_limits.hits + 1
      RETURNING hits
    `
    if (Number(rows[0]?.hits) === 1) {
      await sql`
        DELETE FROM request_limits
        WHERE window_start < NOW() - INTERVAL '2 days'
      `
    }
    return Number(rows[0]?.hits ?? 1) <= limit
  } catch (err) {
    console.error('rate limit fallback:', err instanceof Error ? err.message : err)
    return memoryAllow(key, limit, windowMs)
  }
}

export async function rejectIfLimited(
  req: VercelRequest,
  res: VercelResponse,
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const allowed = await allowLimit(`${key}:${clientIp(req)}`, limit, windowMs)
  if (allowed) return false
  res.status(429).json({ error: 'Too many attempts. Try again later.' })
  return true
}
