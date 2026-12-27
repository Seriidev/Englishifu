import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, getAuthenticatedUser } from '../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../_lib/db.js'

const CEFR_MAP: Record<string, string> = {
  '6': 'C2',
  '5.5': 'C1',
  '5': 'C1',
  '4.5': 'B2',
  '4': 'B2',
  '3.5': 'B1',
  '3': 'B1',
  '2.5': 'A2',
  '2': 'A2',
  '1.5': 'A1',
  '1': 'A1',
  '0.5': 'A1',
  '0': 'A1',
}

function asSection(value: unknown) {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const bandScore = Number(row.bandScore)
  const rawScore = Number(row.rawScore)
  if (!Number.isFinite(bandScore)) return null
  return {
    rawScore: Number.isFinite(rawScore) ? rawScore : 0,
    bandScore,
    ...(row.details && typeof row.details === 'object' ? { details: row.details } : {}),
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const user = await getAuthenticatedUser(req)
  if (!user || user.role !== 'student') {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (req.method === 'GET') {
    try {
      const { rows } = await sql`
        SELECT overall_band_score, section_scores, completed_at
        FROM test_results
        WHERE student_id = ${user.id} AND test_type = 'full-test'
        ORDER BY completed_at DESC
        LIMIT 1
      `
      const row = rows[0] as
        | {
            overall_band_score: string | number | null
            section_scores: unknown
            completed_at: string | Date
          }
        | undefined
      if (!row) return res.status(200).json({ result: null })

      const scores =
        row.section_scores && typeof row.section_scores === 'object'
          ? (row.section_scores as Record<string, unknown>)
          : null
      const reading = asSection(scores?.reading)
      const listening = asSection(scores?.listening)
      const speaking = asSection(scores?.speaking)
      const writing = asSection(scores?.writing)
      if (!reading || !listening || !speaking || !writing) {
        return res.status(200).json({ result: null })
      }

      const overall = Number(row.overall_band_score)
      const overallBandScore = Number.isFinite(overall)
        ? overall
        : Math.round(
            ((reading.bandScore +
              listening.bandScore +
              speaking.bandScore +
              writing.bandScore) /
              4) *
              2,
          ) / 2
      const completedAt =
        row.completed_at instanceof Date
          ? row.completed_at.toISOString()
          : new Date(row.completed_at).toISOString()

      return res.status(200).json({
        result: {
          reading,
          listening,
          speaking,
          writing,
          overallBandScore,
          cefr: CEFR_MAP[String(overallBandScore)] ?? 'N/A',
          completedAt,
          testDurationMinutes: 1,
        },
      })
    } catch (err) {
      console.error('GET test-results:', err)
      return res.status(500).json({ error: 'Failed to load test result' })
    }
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const testType =
    typeof body.testType === 'string' ? body.testType.trim() : 'full-test'
  const overall = Number(body.overallBandScore)
  const sectionScores = body.sectionScores ?? null
  const completedAt =
    typeof body.completedAt === 'string' ? body.completedAt : new Date().toISOString()

  const allowed = new Set(['full-test', 'reading', 'listening', 'speaking', 'writing'])
  if (!allowed.has(testType)) {
    return res.status(400).json({ error: 'Invalid test type' })
  }
  if (!Number.isFinite(overall) || overall < 0 || overall > 6) {
    return res.status(400).json({ error: 'overallBandScore must be between 0 and 6' })
  }

  try {
    const { rows } = await sql`
      INSERT INTO test_results (
        student_id, test_type, overall_band_score, section_scores, completed_at
      )
      VALUES (
        ${user.id},
        ${testType},
        ${overall},
        ${JSON.stringify(sectionScores)}::jsonb,
        ${completedAt}::timestamptz
      )
      RETURNING id
    `
    return res.status(201).json({ ok: true, id: rows[0]?.id })
  } catch (err) {
    console.error('POST test-results:', err)
    return res.status(500).json({ error: 'Failed to save test result' })
  }
}
