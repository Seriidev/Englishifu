import type { VercelRequest, VercelResponse } from '@vercel/node'
import bcrypt from 'bcryptjs'
import { applyCors } from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../_lib/db.js'
import { hashResetToken } from '../../_lib/passwordReset.js'
import { rejectIfLimited } from '../../_lib/rateLimit.js'

const INVALID = 'This reset link is invalid or has expired'

/**
 * POST { token, password, confirmPassword }
 * Consumes a one-time email token and sets a new bcrypt password.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (await rejectIfLimited(req, res, 'reset-password', 10, 60 * 60 * 1000)) {
    return
  }

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const token = typeof body.token === 'string' ? body.token.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const confirmPassword =
    typeof body.confirmPassword === 'string' ? body.confirmPassword : ''

  if (!token || token.length > 200) {
    return res.status(400).json({ error: INVALID })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters' })
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match' })
  }

  try {
    const tokenHash = hashResetToken(token)
    const consumed = await sql`
      UPDATE password_reset_tokens
      SET used_at = NOW()
      WHERE token_hash = ${tokenHash}
        AND used_at IS NULL
        AND expires_at > NOW()
      RETURNING user_id
    `
    const userId = consumed.rows[0]?.user_id as string | undefined
    if (!userId) return res.status(400).json({ error: INVALID })

    const passwordHash = await bcrypt.hash(password, 10)
    const updated = await sql`
      UPDATE app_users SET
        password_hash = ${passwordHash},
        password_changed_at = NOW(),
        updated_at = NOW()
      WHERE id = ${userId}
        AND COALESCE(is_suspended, false) = false
      RETURNING id
    `
    if (!updated.rows[0]) {
      return res.status(400).json({ error: INVALID })
    }

    await sql`
      DELETE FROM password_reset_tokens
      WHERE user_id = ${userId} AND token_hash <> ${tokenHash}
    `
    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('auth/reset-password:', err)
    return res.status(500).json({ error: 'Could not update password' })
  }
}
