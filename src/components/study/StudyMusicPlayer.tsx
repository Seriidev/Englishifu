import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Music,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

interface MusicTrack {
  id: number
  title: string
  artist: string
  audioUrl: string
}

const HIDDEN_KEY = 'englishcore_music_player_hidden_v1'
const REOPEN_SLOT_ID = 'study-music-reopen'
const SPEEDS = [1, 1.25, 1.5, 2]

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const whole = Math.floor(seconds)
  const mins = Math.floor(whole / 60)
  const secs = whole % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function trackLabel(track: MusicTrack) {
  return track.artist ? `${track.artist} — ${track.title}` : track.title
}

export default function StudyMusicPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const loadedIdRef = useRef<number | null>(null)
  const [tracks, setTracks] = useState<MusicTrack[]>([])
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.9)
  const [muted, setMuted] = useState(false)
  const [loop, setLoop] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(HIDDEN_KEY) === '1'
    } catch {
      return false
    }
  })
  const [reopenSlot, setReopenSlot] = useState<HTMLElement | null>(null)

  const track = tracks[index] ?? null

  useEffect(() => {
    let cancelled = false
    void fetch('/api/music', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return { tracks: [] }
        return (await res.json()) as { tracks?: MusicTrack[] }
      })
      .then((data) => {
        if (cancelled) return
        setTracks(Array.isArray(data.tracks) ? data.tracks : [])
      })
      .catch(() => {
        if (!cancelled) setTracks([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume
    audio.muted = muted
    audio.loop = loop
    audio.playbackRate = speed
  }, [loop, muted, speed, volume, track?.id, hidden])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !track) return
    if (loadedIdRef.current !== track.id || !audio.getAttribute('src')) {
      loadedIdRef.current = track.id
      audio.src = track.audioUrl
      audio.load()
      setCurrent(0)
      setDuration(0)
    }
    if (playing && !hidden) {
      void audio.play().catch(() => setPlaying(false))
    } else {
      audio.pause()
    }
  }, [hidden, playing, track])

  useEffect(() => {
    setReopenSlot(document.getElementById(REOPEN_SLOT_ID))
  }, [hidden, track])

  const skip = (step: number) => {
    if (tracks.length === 0) return
    const next = (index + step + tracks.length) % tracks.length
    setIndex(next)
    setPlaying(true)
    if (next === index) {
      const audio = audioRef.current
      if (!audio) return
      audio.currentTime = 0
      void audio.play().catch(() => setPlaying(false))
    }
  }

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      audio.pause()
      setPlaying(false)
    }
  }

  const hide = () => {
    audioRef.current?.pause()
    setPlaying(false)
    setHidden(true)
    try {
      sessionStorage.setItem(HIDDEN_KEY, '1')
    } catch {
      /* ignore */
    }
  }

  const seek = (clientX: number, target: HTMLElement) => {
    const audio = audioRef.current
    if (!audio || !duration) return
    const rect = target.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    audio.currentTime = ratio * duration
    setCurrent(audio.currentTime)
  }

  if (!track) return null

  const audioEl = (
    <audio
      ref={audioRef}
      preload="metadata"
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
      onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
      onEnded={() => {
        if (!loop) skip(1)
      }}
    />
  )

  if (hidden) {
    const reopen = (
      <button
        type="button"
        onClick={() => {
          setHidden(false)
          try {
            sessionStorage.removeItem(HIDDEN_KEY)
          } catch {
            /* ignore */
          }
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
        aria-label="Open music player"
      >
        <Music className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">Music</span>
      </button>
    )
    return (
      <>
        {audioEl}
        {reopenSlot ? createPortal(reopen, reopenSlot) : null}
      </>
    )
  }

  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0

  return (
    <div className="border-t border-slate-200 bg-white text-slate-800 dark:border-white/10 dark:bg-[#1b2433] dark:text-white">
      {audioEl}
      <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => skip(-1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-white/80 dark:hover:bg-white/10"
            aria-label="Previous track"
          >
            <SkipBack className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-800 hover:bg-slate-100 dark:text-white dark:hover:bg-white/10"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <Pause className="h-4 w-4" aria-hidden />
            ) : (
              <Play className="h-4 w-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => skip(1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-white/80 dark:hover:bg-white/10"
            aria-label="Next track"
          >
            <SkipForward className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <p className="min-w-0 flex-1 truncate text-center text-sm font-medium">
          {trackLabel(track)}
        </p>

        <div className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500 sm:gap-2 dark:text-white/80">
          <span className="tabular-nums">{formatTime(current)}</span>
          <button
            type="button"
            onClick={() => setMuted((value) => !value)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4" aria-hidden />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(event) => {
              const next = Number(event.target.value)
              setVolume(next)
              setMuted(next === 0)
            }}
            className="hidden h-1 w-16 accent-slate-700 md:block dark:accent-white"
            aria-label="Volume"
          />
          <button
            type="button"
            onClick={() => setLoop((value) => !value)}
            className={`hidden h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 sm:inline-flex dark:hover:bg-white/10 ${
              loop ? 'text-indigo-500 dark:text-indigo-300' : 'text-slate-500 dark:text-white/80'
            }`}
            aria-label={loop ? 'Disable repeat' : 'Repeat track'}
            aria-pressed={loop}
          >
            <Repeat className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() =>
              setSpeed((value) => SPEEDS[(SPEEDS.indexOf(value) + 1) % SPEEDS.length] ?? 1)
            }
            className="rounded-md px-1.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="Playback speed"
          >
            {speed}X
          </button>
          <button
            type="button"
            onClick={hide}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="Close player"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      <button
        type="button"
        className="block h-1 w-full bg-slate-200 dark:bg-white/10"
        aria-label="Seek"
        onClick={(event) => seek(event.clientX, event.currentTarget)}
      >
        <span
          className="block h-full bg-[#3b82f6]"
          style={{ width: `${progress}%` }}
        />
      </button>
    </div>
  )
}
