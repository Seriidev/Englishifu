import { useEffect, useState, type FormEvent } from 'react'
import { Music, Trash2 } from 'lucide-react'
import {
  deleteAdminMusic,
  fetchAdminMusic,
  fileToDataUrl,
  saveAdminMusic,
  updateAdminMusic,
  type AdminMusicTrack,
} from '../../utils/adminPanelApi'
import { adminBtn, adminMuted, adminPageTitle } from './adminUi'

const AUDIO_ACCEPT = 'audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/webm,.mp3,.wav,.ogg,.m4a,.aac'

export default function AdminMusicPage() {
  const [tracks, setTracks] = useState<AdminMusicTrack[]>([])
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    try {
      setTracks(await fetchAdminMusic())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load music')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    const okType =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|ogg|m4a|aac|webm)$/i.test(file.name)
    if (!okType) {
      setError('Please upload an MP3, WAV, OGG, or M4A file')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Audio must be under 20MB')
      return
    }
    setError(null)
    setFileName(file.name)
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''))
    }
    setAudioUrl(await fileToDataUrl(file))
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    if (!audioUrl) {
      setError('Upload an audio file')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await saveAdminMusic({
        title: title.trim(),
        artist: artist.trim(),
        audioUrl,
        fileName,
        isPublished: true,
      })
      setTitle('')
      setArtist('')
      setAudioUrl('')
      setFileName('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (track: AdminMusicTrack) => {
    try {
      await updateAdminMusic(track.id, {
        title: track.title,
        artist: track.artist,
        isPublished: !track.isPublished,
        displayOrder: track.displayOrder,
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update track')
    }
  }

  const remove = async (track: AdminMusicTrack) => {
    try {
      await deleteAdminMusic(track.id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete track')
    }
  }

  return (
    <div>
      <h1 className={adminPageTitle}>Music</h1>
      <p className={`mt-1 ${adminMuted}`}>
        Upload tracks for the player under the student and tutor headers.
      </p>
      {error ? (
        <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {error}
        </p>
      ) : null}

      <form
        onSubmit={(e) => void onSubmit(e)}
        className="mt-6 max-w-xl space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <p className="text-sm font-semibold">Add track</p>
        <label className="block text-sm font-medium">
          Title
          <input
            required
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Artist
          <input
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Audio file
          <input
            type="file"
            accept={AUDIO_ACCEPT}
            className="mt-1 block w-full text-sm"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </label>
        {fileName ? (
          <p className="text-sm text-slate-500">{fileName}</p>
        ) : null}
        <button type="submit" disabled={saving} className={adminBtn}>
          {saving ? 'Uploading…' : 'Upload track'}
        </button>
      </form>

      <ul className="mt-6 space-y-3">
        {tracks.map((track) => (
          <li
            key={track.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Music className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{track.title}</p>
              <p className="truncate text-xs text-slate-500">
                {track.artist || 'Unknown artist'}
                {track.fileName ? ` · ${track.fileName}` : ''}
              </p>
            </div>
            <audio controls src={track.audioUrl} className="h-9 max-w-full" preload="none" />
            <button
              type="button"
              onClick={() => void togglePublished(track)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              {track.isPublished ? 'Published' : 'Hidden'}
            </button>
            <button
              type="button"
              onClick={() => void remove(track)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${track.title}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {tracks.length === 0 ? (
        <p className={`mt-6 ${adminMuted}`}>No tracks yet. Upload the first song above.</p>
      ) : null}
    </div>
  )
}
