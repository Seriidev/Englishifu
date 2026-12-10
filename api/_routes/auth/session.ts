import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  applyCors,
  fetchAppUserById,
  getAuthenticatedUser,
  issueSession,
} from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured } from '../../_lib/db.js'

/**
 * Refresh a bearer token for the user who already has a valid session.
 * The body is ignored. This endpoint does not create accounts or sign in as someone else.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const user = await getAuthenticatedUser(req)
  if (!user) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const row = await fetchAppUserById(user.id)
    if (!row || row.is_suspended) {
      return res.status(401).json({ error: 'Unauthorized' })
    }
    return res.status(200).json(issueSession(res, row))
  } catch (err) {
    console.error('auth/session error:', err)
    return res.status(500).json({ error: 'Failed to refresh session' })
  }
}
