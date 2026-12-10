import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, fetchAppUserByEmail } from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured } from '../../_lib/db.js'
import { sendPasswordResetEmail } from '../../_lib/passwordReset.js'
import { rejectIfLimited } from '../../_lib/rateLimit.js'

const GENERIC = {
  ok: true,
  message: 'If an account exists for that email, we sent a reset link.',
}

/**
 * POST { email }
 * Always the same success response. A reset link is emailed only when the account exists.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (
    await rejectIfLimited(req, res, 'forgot-password', 5, 60 * 60 * 1000)
  ) {
    return
  }

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Enter a valid email' })
  }

  try {
    const user = await fetchAppUserByEmail(email)
    if (user && !user.is_suspended) {
      await sendPasswordResetEmail(user.id, user.email)
    }
    return res.status(200).json(GENERIC)
  } catch (err) {
    console.error('auth/forgot-password:', err)
    return res.status(200).json(GENERIC)
  }
}
