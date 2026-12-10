import { createHash, randomBytes } from 'crypto'
import { sql } from './db.js'
import { appBaseUrl, sendEmail } from './sendEmail.js'

const TTL_MS = 1000 * 60 * 30

export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function sendPasswordResetEmail(
  userId: string,
  email: string,
): Promise<void> {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashResetToken(token)
  const expiresAt = new Date(Date.now() + TTL_MS).toISOString()

  await sql`
    DELETE FROM password_reset_tokens
    WHERE user_id = ${userId} AND used_at IS NULL
  `
  await sql`
    INSERT INTO password_reset_tokens (token_hash, user_id, expires_at)
    VALUES (${tokenHash}, ${userId}, ${expiresAt}::timestamptz)
  `

  const link = `${appBaseUrl()}/forgot-password?token=${encodeURIComponent(token)}`
  await sendEmail(
    email,
    'Reset your Englishcore password',
    `<!doctype html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#0f172a">
  <p>We received a request to reset the password for your Englishcore account.</p>
  <p><a href="${link}">Choose a new password</a></p>
  <p>This link expires in 30 minutes. If you did not ask for this, you can ignore the email.</p>
</body>
</html>`,
  )
}
