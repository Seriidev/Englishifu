import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../../../_lib/auth.js'
import { verifyAdminSession } from '../../../_lib/adminAuth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../../_lib/db.js'
import { mapMusicTrack, type MusicTrackRow } from '../../../_lib/musicTrack.js'

function cleanText(value: unknown, max: number) {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (!verifyAdminSession(req)) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  if (!isDbConfigured()) {
    return res.status(503).json(dbUnavailableResponse())
  }

  const id = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id)
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid id' })
  }

  if (req.method === 'DELETE') {
    try {
      await sql`DELETE FROM music_tracks WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    } catch (err) {
      console.error('DELETE admin/music:', err)
      return res.status(500).json({ error: 'Failed to delete track' })
    }
  }

  if (req.method !== 'PATCH') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const title = cleanText(body.title, 120)
  const artist = cleanText(body.artist, 120)
  if (!title) return res.status(400).json({ error: 'Title is required' })

  try {
    const { rows } = await sql`
      UPDATE music_tracks
      SET
        title = ${title},
        artist = ${artist},
        is_published = ${body.isPublished !== false},
        display_order = ${Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : 0},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING id, title, artist, audio_url, file_name, is_published, display_order
    `
    if (!rows[0]) return res.status(404).json({ error: 'Track not found' })
    return res.status(200).json({ track: mapMusicTrack(rows[0] as MusicTrackRow) })
  } catch (err) {
    console.error('PATCH admin/music:', err)
    return res.status(500).json({ error: 'Failed to update track' })
  }
}
