import { publicMediaUrl } from './saveMedia.js'

export interface MusicTrackRow {
  id: number
  title: string
  artist: string
  audio_url: string
  file_name: string | null
  is_published: boolean
  display_order: number
}

export function mapMusicTrack(row: MusicTrackRow) {
  return {
    id: Number(row.id),
    title: String(row.title || ''),
    artist: String(row.artist || ''),
    audioUrl: publicMediaUrl(row.audio_url) || String(row.audio_url || ''),
    fileName: row.file_name ? String(row.file_name) : null,
    isPublished: Boolean(row.is_published),
    displayOrder: Number(row.display_order) || 0,
  }
}

export function isAudioDataUrl(value: string) {
  return /^data:audio\/[a-z0-9.+-]+;base64,/i.test(value)
}
