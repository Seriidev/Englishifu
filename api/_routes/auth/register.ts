import type { VercelRequest, VercelResponse } from '@vercel/node'
import bcrypt from 'bcryptjs'
import {
  allocateUniqueHandle,
  applyCors,
  fetchAppUserByEmail,
  fetchAppUserById,
  issueSession,
  newUserId,
} from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../_lib/db.js'
import { claimDailyLoginXp } from '../../_lib/dailyBonus.js'
import { sendVerificationEmail } from '../../_lib/emailVerify.js'
import { rejectIfLimited } from '../../_lib/rateLimit.js'
import { allocateReferralCode } from '../../_lib/rewards.js'
import type { AppUserRow } from '../../_lib/userMapper.js'

/**
 * POST { role, fullName, email, password }
 * Creates app_users row (bcrypt password_hash), sets session cookie, returns { user, token }.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (await rejectIfLimited(req, res, 'register', 8, 60 * 60 * 1000)) return

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }
  if (!process.env.SESSION_SECRET && !process.env.JWT_SECRET && !process.env.BOOKING_AUTH_SECRET) {
    return res.status(503).json({ error: 'SESSION_SECRET is not configured on the server' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const role = body.role === 'tutor' ? 'tutor' : body.role === 'student' ? 'student' : null
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : ''
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const referralCode =
    typeof body.referralCode === 'string'
      ? body.referralCode.trim().toUpperCase()
      : ''
  const marketingOptIn = body.marketingOptIn === true

  if (!role) return res.status(400).json({ error: 'Invalid role' })
  if (!fullName) return res.status(400).json({ error: 'Full name is required' })
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email is required' })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' })
  }

  try {
    const existing = await fetchAppUserByEmail(email)
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' })
    }

    const id = newUserId()
    const handle = await allocateUniqueHandle(fullName, email)
    const passwordHash = await bcrypt.hash(password, 10)
    const ownCode = await allocateReferralCode(handle)

    if (role === 'student') {
      const { rows } = await sql`
        INSERT INTO app_users (
          id, email, password_hash, full_name, handle, role,
          is_public_profile, xp, daily_streak, referral_code,
          marketing_opt_in, email_verified, created_at, updated_at
        )
        VALUES (
          ${id},
          ${email},
          ${passwordHash},
          ${fullName},
          ${handle},
          ${'student'},
          true,
          0,
          0,
          ${ownCode},
          ${marketingOptIn},
          false,
          NOW(),
          NOW()
        )
        RETURNING *
      `
      return finishSignup(res, id, email, referralCode, rows[0] as AppUserRow, true)
    }

    const { rows } = await sql`
      INSERT INTO app_users (
        id, email, password_hash, full_name, handle, role,
        status, position, is_public_profile, daily_streak,
        certifications, referral_code, marketing_opt_in, email_verified,
        created_at, updated_at
      )
      VALUES (
        ${id},
        ${email},
        ${passwordHash},
        ${fullName},
        ${handle},
        ${'tutor'},
        ${'incomplete'},
        ${'Teacher'},
        true,
        0,
        ${'[]'}::jsonb,
        ${ownCode},
        ${marketingOptIn},
        false,
        NOW(),
        NOW()
      )
      RETURNING *
    `
    return finishSignup(res, id, email, referralCode, rows[0] as AppUserRow, false)
  } catch (err) {
    console.error('auth/register:', err)
    return res.status(500).json({ error: 'Failed to register' })
  }
}

async function finishSignup(
  res: VercelResponse,
  id: string,
  email: string,
  referralCode: string,
  row: AppUserRow,
  claimXp: boolean,
) {
  const mailed = await sendVerificationEmail(id, email)
  if (mailed.ok) {
    await attachReferral(id, email, referralCode)
    return res.status(201).json({ ok: true, verifyEmail: true })
  }
  if (mailed.skipped && !process.env.VERCEL) {
    await sql`UPDATE app_users SET email_verified = true WHERE id = ${id}`
    await attachReferral(id, email, referralCode)
    if (claimXp) await claimDailyLoginXp(id)
    const fresh = (await fetchAppUserById(id)) ?? row
    return res.status(201).json(issueSession(res, fresh))
  }
  await sql`DELETE FROM app_users WHERE id = ${id}`
  return res.status(503).json({
    error: 'Could not send the confirmation email. Try again later.',
  })
}

async function attachReferral(
  invitedUserId: string,
  invitedEmail: string,
  referralCode: string,
) {
  if (!referralCode) return
  try {
    const { rows } = await sql`
      SELECT id, referral_code
      FROM app_users
      WHERE upper(referral_code) = ${referralCode}
        AND id <> ${invitedUserId}
      LIMIT 1
    `
    const referrer = rows[0] as
      | { id: string; referral_code: string }
      | undefined
    if (!referrer) return
    await sql`
      INSERT INTO referrals (
        referrer_id, referral_code, invited_email, invited_user_id, status
      )
      VALUES (
        ${referrer.id},
        ${referrer.referral_code},
        ${invitedEmail},
        ${invitedUserId},
        ${'pending'}
      )
      ON CONFLICT DO NOTHING
    `
  } catch (err) {
    console.error('attachReferral:', err)
  }
}
