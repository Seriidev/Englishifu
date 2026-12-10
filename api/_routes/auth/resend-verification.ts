import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, fetchAppUserByEmail } from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured } from '../../_lib/db.js'
import { sendVerificationEmail } from '../../_lib/emailVerify.js'
import { rejectIfLimited } from '../../_lib/rateLimit.js'

const GENERIC = {
  ok: true,
  message: 'If that account still needs confirmation, we sent another email.',
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (await rejectIfLimited(req, res, 'resend-verification', 5, 60 * 60 * 1000)) {
    return
  }
  if (!isDbConfigured()) return res.status(503).json(dbUnavailableResponse())

  const body = (req.body ?? {}) as Record<string, unknown>
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Enter a valid email' })
  }

  try {
    const user = await fetchAppUserByEmail(email)
    if (user && user.email_verified === false && !user.is_suspended) {
      await sendVerificationEmail(user.id, user.email)
    }
    return res.status(200).json(GENERIC)
  } catch (err) {
    console.error('auth/resend-verification:', err)
    return res.status(200).json(GENERIC)
  }
}
