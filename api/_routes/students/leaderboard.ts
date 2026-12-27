import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, getAuthenticatedUser } from '../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../_lib/db.js'
import { persistAvatarOnRows } from '../../_lib/persistMedia.js'
import { publicMediaUrl } from '../../_lib/saveMedia.js'

const TOP_LIMIT = 100
const CEFR = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const user = await getAuthenticatedUser(req)
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const sortRaw = Array.isArray(req.query.sort) ? req.query.sort[0] : req.query.sort
  const sort =
    sortRaw === 'boosts' || sortRaw === 'ranks' ? sortRaw : 'stars'
  const cefrScore: Record<string, number> = {
    A1: 1,
    A2: 2,
    B1: 3,
    B2: 4,
    C1: 5,
    C2: 6,
  }

  try {
    const { rows } = await sql`
      SELECT
        u.id,
        u.full_name,
        u.handle,
        u.avatar_url,
        COALESCE(u.xp, 0)::int AS xp,
        u.cefr_level,
        COALESCE(u.is_public_profile, true) AS is_public,
        u.created_at,
        (
          u.last_activity_date = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ashgabat')::date
        ) AS daily_claimed,
        (
          SELECT COUNT(*)::int
          FROM student_boosts sb
          WHERE sb.student_id = u.id
            AND sb.kind IN ('daily', 'admin', 'exchange')
        ) AS boost_count
      FROM app_users u
      WHERE u.role = 'student'
        AND COALESCE(u.is_suspended, false) = false
    `

    rows.sort((a, b) => {
      const aXp = Number(a.xp) || 0
      const bXp = Number(b.xp) || 0
      const aBoosts = Number(a.boost_count) || 0
      const bBoosts = Number(b.boost_count) || 0
      const aRank = cefrScore[String(a.cefr_level || '')] || 0
      const bRank = cefrScore[String(b.cefr_level || '')] || 0
      if (sort === 'boosts' && bBoosts !== aBoosts) return bBoosts - aBoosts
      if (sort === 'ranks' && bRank !== aRank) return bRank - aRank
      if (bXp !== aXp) return bXp - aXp
      const aCreated = new Date(String(a.created_at || 0)).getTime()
      const bCreated = new Date(String(b.created_at || 0)).getTime()
      if (aCreated !== bCreated) return aCreated - bCreated
      return String(a.id).localeCompare(String(b.id))
    })

    const ranked = rows.map((row, index) => ({ ...row, rank: index + 1 }))
    const visible = ranked.filter(
      (row) => Number(row.rank) <= TOP_LIMIT || String(row.id) === user.id,
    )

    await persistAvatarOnRows(visible)

    const { rows: countRows } = await sql`
      SELECT COUNT(*)::int AS total
      FROM app_users u
      WHERE u.role = 'student'
        AND COALESCE(u.is_suspended, false) = false
    `

    const entries = visible.map((row) => {
      const id = String(row.id)
      const isCurrentUser = id === user.id
      const isPublic = row.is_public !== false
      const cefr = typeof row.cefr_level === 'string' ? row.cefr_level : ''
      return {
        id,
        rank: Number(row.rank) || 0,
        fullName: String(row.full_name || 'Student'),
        handle:
          (isPublic || isCurrentUser) && row.handle
            ? String(row.handle)
            : undefined,
        avatarUrl: publicMediaUrl(row.avatar_url) ?? undefined,
        xp: Number(row.xp) || 0,
        cefrLevel: CEFR.has(cefr) ? cefr : undefined,
        dailyBonusClaimedToday: Boolean(row.daily_claimed),
        boostCount: Number(row.boost_count) || 0,
        isCurrentUser,
      }
    })

    return res.status(200).json({
      entries,
      total: Number(countRows[0]?.total) || entries.length,
    })
  } catch (err) {
    console.error('GET students/leaderboard:', err)
    return res.status(500).json({ error: 'Failed to load leaderboard' })
  }
}
