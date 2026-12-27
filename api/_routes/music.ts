import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors, getAuthenticatedUser } from '../_lib/auth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../_lib/db.js'
import { mapMusicTrack, type MusicTrackRow } from '../_lib/musicTrack.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getAuthenticatedUser(req)
  if (!user) return res.status(401).json({ error: 'Sign in to listen' })
  if (!isDbConfigured()) return res.status(503).json(dbUnavailableResponse())

  try {
    const { rows } = await sql`
      SELECT id, title, artist, audio_url, file_name, is_published, display_order
      FROM music_tracks
      WHERE is_published = true
      ORDER BY display_order ASC, id ASC
      LIMIT 100
    `
    return res.status(200).json({
      tracks: (rows as MusicTrackRow[]).map(mapMusicTrack),
    })
  } catch (err) {
    console.error('GET music:', err)
    return res.status(500).json({ error: 'Failed to load music' })
  }
}
