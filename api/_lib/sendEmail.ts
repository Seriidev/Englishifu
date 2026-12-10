import { createHmac, timingSafeEqual } from 'crypto'
import fs from 'fs'
import path from 'path'
import { Resend } from 'resend'

const FROM =
  process.env.RESEND_FROM || 'Englishcore <hello@englishcore.com>'

function unsubSecret(): string | null {
  return (
    process.env.SESSION_SECRET ||
    process.env.JWT_SECRET ||
    process.env.BOOKING_AUTH_SECRET ||
    null
  )
}

export function appBaseUrl(): string {
  if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL.replace(/\/$/, '')
  try {
    const file = path.join(process.cwd(), 'data', 'home-url.txt')
    const url = fs.readFileSync(file, 'utf8').trim().replace(/\/$/, '')
    if (url.startsWith('https://')) return url
  } catch {
    /* this PC is not publishing a public URL */
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:5173'
}

export function unsubscribeToken(userId: string): string | null {
  const secret = unsubSecret()
  if (!secret) return null
  const sig = createHmac('sha256', secret)
    .update(`unsub:${userId}`)
    .digest('base64url')
  return `${userId}.${sig}`
}

export function userIdFromUnsubscribeToken(token: string): string | null {
  const secret = unsubSecret()
  if (!secret) return null
  const idx = token.lastIndexOf('.')
  if (idx <= 0) return null
  const userId = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  if (!userId || !sig) return null
  const expected = createHmac('sha256', secret)
    .update(`unsub:${userId}`)
    .digest('base64url')
  try {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  } catch {
    return null
  }
  return userId
}

export function unsubscribeUrl(userId: string): string {
  const token = unsubscribeToken(userId)
  if (!token) return `${appBaseUrl()}/`
  return `${appBaseUrl()}/api/unsubscribe?t=${encodeURIComponent(token)}`
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.warn('RESEND_API_KEY is not set — skipping email to', to)
    return { ok: false, skipped: true }
  }
  try {
    const resend = new Resend(key)
    const { error } = await resend.emails.send({
      from: FROM,
      to,
      subject,
      html,
    })
    if (error) {
      console.error('Resend error:', error)
      return { ok: false, error: error.message }
    }
    return { ok: true }
  } catch (err) {
    console.error('sendEmail:', err)
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to send email',
    }
  }
}

export function wrapMarketingHtml(bodyHtml: string, userId: string): string {
  const unsub = unsubscribeUrl(userId)
  return `<!doctype html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#0f172a">
  ${bodyHtml}
  <hr style="margin:24px 0;border:none;border-top:1px solid #e2e8f0" />
  <p style="font-size:12px;color:#64748b">
    You received this because you opted in to Englishcore emails.
    <a href="${unsub}">Unsubscribe</a>
  </p>
</body>
</html>`
}
