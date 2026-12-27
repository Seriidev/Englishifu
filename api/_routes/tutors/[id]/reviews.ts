import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, getAuthenticatedUser } from '../../../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../../_lib/db.js'
import { publicMediaUrl } from '../../../_lib/saveMedia.js'

function pathSegment(req: VercelRequest): string {
  const raw = req.query.id ?? req.query.handle
  const value = Array.isArray(raw) ? raw[0] : raw
  return String(value ?? '')
    .replace(/^@/, '')
    .trim()
    .toLowerCase()
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const handle = pathSegment(req)
  if (!handle) {
    return res.status(400).json({ error: 'Missing tutor handle' })
  }

  try {
    const tutorResult = await sql`
      SELECT id FROM app_users
      WHERE lower(handle) = ${handle} AND role = 'tutor'
      LIMIT 1
    `
    if (tutorResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tutor not found' })
    }
    const tutorId = String(tutorResult.rows[0].id)

    const { rows } = await sql`
      SELECT
        r.id,
        r.booking_id,
        r.tutor_id,
        r.student_id,
        r.rating,
        r.comment,
        r.created_at,
        u.full_name AS student_name,
        u.avatar_url AS student_avatar,
        u.handle AS student_handle
      FROM reviews r
      JOIN app_users u ON u.id = r.student_id
      WHERE r.tutor_id = ${tutorId}
      ORDER BY r.created_at DESC
      LIMIT 20
    `

    for (const row of rows) {
      row.student_avatar = publicMediaUrl(row.student_avatar)
    }

    const stats = await sql`
      SELECT
        COUNT(*)::int AS total,
        COALESCE(AVG(rating), 0) AS avg_rating
      FROM reviews
      WHERE tutor_id = ${tutorId}
    `
    const totalReviews = Number(stats.rows[0]?.total) || 0
    const avgRating = Number(stats.rows[0]?.avg_rating) || 0

    const viewer = await getAuthenticatedUser(req)
    let alreadyReviewed = false
    let viewerRating: number | null = null
    if (viewer?.role === 'student') {
      const mine = await sql`
        SELECT rating FROM reviews
        WHERE tutor_id = ${tutorId} AND student_id = ${viewer.id}
        LIMIT 1
      `
      if (mine.rows[0]) {
        alreadyReviewed = true
        viewerRating = Number(mine.rows[0].rating)
      }
    }

    return res.status(200).json({
      reviews: rows,
      averageRating: Math.round(avgRating * 10) / 10,
      totalReviews,
      alreadyReviewed,
      viewerRating,
    })
  } catch (err) {
    console.error('GET tutor reviews:', err)
    return res.status(500).json({ error: 'Failed to load reviews' })
  }
}
