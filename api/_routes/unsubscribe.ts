import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../_lib/db.js'
import { userIdFromUnsubscribeToken } from '../_lib/sendEmail.js'

function page(title: string, message: string, status = 200) {
  return {
    status,
    html: `<!doctype html><html><body style="font-family:system-ui;padding:2rem">
        <h1>${title}</h1>
        <p>${message}</p>
      </body></html>`,
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const token = typeof req.query.t === 'string' ? req.query.t.trim() : ''
  const uid = userIdFromUnsubscribeToken(token)
  if (!uid) {
    const invalid = page(
      'Link expired',
      'This unsubscribe link is invalid. Use the latest link from an Englishcore email.',
      400,
    )
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(invalid.status).send(invalid.html)
  }

  try {
    await sql`
      UPDATE app_users
      SET email_unsubscribed = true,
          marketing_opt_in = false,
          updated_at = NOW()
      WHERE id = ${uid}
    `
    const ok = page(
      'Unsubscribed',
      'You will no longer receive marketing emails from Englishcore.',
    )
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(ok.status).send(ok.html)
  } catch (err) {
    console.error('unsubscribe:', err)
    return res.status(500).send('Could not unsubscribe')
  }
}
