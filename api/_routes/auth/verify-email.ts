import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../_lib/db.js'
import { readEmailVerifyToken } from '../../_lib/emailVerify.js'
import { appBaseUrl } from '../../_lib/sendEmail.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const token = typeof req.query.token === 'string' ? req.query.token.trim() : ''
  const userId = token ? readEmailVerifyToken(token) : null
  if (!userId) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(400).send(
      '<!doctype html><html><body style="font-family:system-ui;padding:2rem"><h1>Link expired</h1><p>This confirmation link is invalid. Sign up again or request a new email.</p></body></html>',
    )
  }

  try {
    await sql`
      UPDATE app_users
      SET email_verified = true, updated_at = NOW()
      WHERE id = ${userId}
    `
    res.setHeader('Location', `${appBaseUrl()}/login?verified=1`)
    return res.status(302).end()
  } catch (err) {
    console.error('auth/verify-email:', err)
    return res.status(500).send('Could not confirm this email')
  }
}
