import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, getAuthenticatedUser } from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../_lib/db.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const user = await getAuthenticatedUser(req)
  if (!user || user.role !== 'student') {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  try {
    const result = await sql`
      SELECT 1
      FROM speaking_club_participants
      WHERE student_id = ${user.id}
      LIMIT 1
    `
    return res.status(200).json({
      speakingClubJoined: result.rows.length > 0,
    })
  } catch (err) {
    console.error('GET student badge stats:', err)
    return res.status(500).json({ error: 'Failed to load badge stats' })
  }
}
