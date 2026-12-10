import { createHmac, timingSafeEqual } from 'crypto'
import { appBaseUrl, sendEmail } from './sendEmail.js'

const TTL_MS = 1000 * 60 * 60 * 24

function secret(): string | null {
  return (
    process.env.SESSION_SECRET ||
    process.env.JWT_SECRET ||
    process.env.BOOKING_AUTH_SECRET ||
    null
  )
}

export function signEmailVerifyToken(userId: string): string {
  const key = secret()
  if (!key) throw new Error('SESSION_SECRET is not configured')
  const body = Buffer.from(
    JSON.stringify({
      uid: userId,
      purpose: 'verify-email',
      exp: Date.now() + TTL_MS,
    }),
  ).toString('base64url')
  const sig = createHmac('sha256', key).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function readEmailVerifyToken(token: string): string | null {
  const key = secret()
  if (!key) return null
  const idx = token.lastIndexOf('.')
  if (idx <= 0) return null
  const body = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = createHmac('sha256', key).update(body).digest('base64url')
  try {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  } catch {
    return null
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      uid?: string
      purpose?: string
      exp?: number
    }
    if (payload.purpose !== 'verify-email' || !payload.uid) return null
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null
    return payload.uid
  } catch {
    return null
  }
}

export async function sendVerificationEmail(userId: string, email: string) {
  const token = signEmailVerifyToken(userId)
  const link = `${appBaseUrl()}/api/auth/verify-email?token=${encodeURIComponent(token)}`
  return sendEmail(
    email,
    'Confirm your Englishcore email',
    `<!doctype html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#0f172a">
  <p>Confirm this email address to finish creating your Englishcore account.</p>
  <p><a href="${link}">Confirm email</a></p>
  <p>This link expires in 24 hours. If you did not sign up, you can ignore this email.</p>
</body>
</html>`,
  )
}
