import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../../../_lib/auth.js'
import { verifyAdminSession } from '../../../_lib/adminAuth.js'
import { dbUnavailableResponse, isDbConfigured, sql } from '../../../_lib/db.js'
import {
  isAudioDataUrl,
  mapMusicTrack,
  type MusicTrackRow,
} from '../../../_lib/musicTrack.js'
import { persistIfDataUrl } from '../../../_lib/saveMedia.js'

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

  if (req.method === 'GET') {
    try {
      const { rows } = await sql`
        SELECT id, title, artist, audio_url, file_name, is_published, display_order
        FROM music_tracks
        ORDER BY display_order ASC, id DESC
        LIMIT 200
      `
      return res.status(200).json({
        tracks: (rows as MusicTrackRow[]).map(mapMusicTrack),
      })
    } catch (err) {
      console.error('GET admin/music:', err)
      return res.status(500).json({ error: 'Failed to load music' })
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const title = cleanText(body.title, 120)
  const artist = cleanText(body.artist, 120)
  const fileName = cleanText(body.fileName, 180)
  const audioUrl = typeof body.audioUrl === 'string' ? body.audioUrl : ''
  if (!title) return res.status(400).json({ error: 'Title is required' })
  if (!audioUrl || !isAudioDataUrl(audioUrl)) {
    return res.status(400).json({ error: 'Please upload an audio file' })
  }

  try {
    const stored = await persistIfDataUrl(audioUrl, 'music')
    if (!stored) return res.status(400).json({ error: 'Could not save this audio file' })
    const { rows } = await sql`
      INSERT INTO music_tracks (title, artist, audio_url, file_name, is_published, display_order)
      VALUES (
        ${title},
        ${artist},
        ${stored},
        ${fileName || null},
        ${body.isPublished !== false},
        ${Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : 0}
      )
      RETURNING id, title, artist, audio_url, file_name, is_published, display_order
    `
    return res.status(201).json({ track: mapMusicTrack(rows[0] as MusicTrackRow) })
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (/under \d+MB|uploaded file|Invalid file/i.test(msg)) {
      return res.status(400).json({ error: msg })
    }
    console.error('POST admin/music:', err)
    return res.status(500).json({ error: 'Failed to save track' })
  }
}
