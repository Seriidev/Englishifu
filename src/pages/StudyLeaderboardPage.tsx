import { Link, useNavigate } from 'react-router-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Crown, Star, Zap } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { studentPublicProfilePath } from '../utils/authStorage'
import {
  fetchStudentLeaderboard,
  fetchStudentXpStats,
  subscribeStudentXp,
  type LeaderboardSort,
  type StudentXpStats,
} from '../utils/studentXp'
import { pollWhenVisible } from '../utils/pollWhenVisible'
import { isCefrLevel } from '../types/cefr'
import type { LeaderboardEntry } from '../types/studyContent'
import CefrRankHint from '../components/profile/CefrRankHint'
import SectionTitleHint from '../components/study/SectionTitleHint'

const SORTS: { id: LeaderboardSort; label: string }[] = [
  { id: 'stars', label: 'Stars' },
  { id: 'boosts', label: 'Boosts' },
  { id: 'ranks', label: 'Ranks' },
]

function crownClass(rank: number) {
  if (rank === 1) return 'text-amber-400'
  if (rank === 2) return 'text-slate-400'
  if (rank === 3) return 'text-orange-400'
  return 'text-slate-400'
}

function Avatar({
  name,
  url,
  size,
}: {
  name: string
  url?: string
  size: string
}) {
  const initial = name.charAt(0).toUpperCase() || 'S'
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    )
  }
  return (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-semibold text-indigo-700`}
    >
      {initial}
    </span>
  )
}

export default function StudyLeaderboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const student = user?.role === 'student' ? user : null
  const [rows, setRows] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sort, setSort] = useState<LeaderboardSort>('stars')
  const [stats, setStats] = useState<StudentXpStats | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const panelRef = useRef<HTMLElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchStudentLeaderboard(sort)
      setRows(data.entries)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard')
    } finally {
      setLoading(false)
    }
  }, [sort])

  useEffect(() => {
    void load()
    const studentId = student?.id
    const unsubscribe = subscribeStudentXp(() => {
      void load()
    }, studentId)
    const stopPoll = pollWhenVisible(() => {
      void load()
    }, 60_000)
    return () => {
      unsubscribe()
      stopPoll()
    }
  }, [load, student?.id])

  useEffect(() => {
    if (!student) return
    let cancelled = false
    void fetchStudentXpStats()
      .then((next) => {
        if (!cancelled) setStats(next)
      })
      .catch(() => {
        if (!cancelled) setStats(null)
      })
    return () => {
      cancelled = true
    }
  }, [student, rows])

  const me = rows.find((entry) => entry.isCurrentUser)
  const selected =
    rows.find((entry) => entry.id === selectedId) ?? me ?? null
  const viewingSelf = !selected || selected.isCurrentUser
  const panelXp = viewingSelf
    ? (stats?.xp ?? selected?.xp ?? student?.xp ?? 0)
    : (selected?.xp ?? 0)
  const panelName = selected?.fullName || student?.fullName || 'Student'
  const panelHandle = selected?.handle || (viewingSelf ? student?.handle : undefined)
  const panelAvatar = selected?.avatarUrl || (viewingSelf ? student?.avatarUrl : undefined)
  const panelDaily = viewingSelf
    ? Boolean(stats?.dailyBonusClaimedToday ?? selected?.dailyBonusClaimedToday)
    : Boolean(selected?.dailyBonusClaimedToday)
  const panelBoosts = viewingSelf
    ? (stats?.boostCount ?? selected?.boostCount ?? 0)
    : (selected?.boostCount ?? 0)

  const selectStudent = (id: string) => {
    setSelectedId(id)
    if (window.matchMedia('(max-width: 1279px)').matches) {
      window.requestAnimationFrame(() => {
        panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitleHint
            title="Leaderboard"
            hint="See how students rank by Stars, Boosts, or CEFR Ranks, then open a profile."
          />
          <div className="flex flex-wrap gap-2">
            {SORTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSort(item.id)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  sort === item.id
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading && rows.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white px-4 py-10 text-center text-sm text-slate-500">
            Loading students…
          </div>
        ) : error && rows.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white px-4 py-10 text-center text-sm text-slate-500">
            {error}
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
            No students yet. Rankings appear as soon as people sign up.
          </div>
        ) : (
          <ol className="space-y-2">
            {rows.map((entry) => {
              const profilePath = entry.handle
                ? studentPublicProfilePath(entry.handle)
                : null
              const cefr = isCefrLevel(entry.cefrLevel)
                ? entry.cefrLevel
                : undefined
              const highlighted = entry.rank === 1 || entry.isCurrentUser
              const isSelected = selected?.id === entry.id
              return (
                <li key={entry.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => selectStudent(entry.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        selectStudent(entry.id)
                      }
                    }}
                    aria-pressed={isSelected}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-3 py-3 text-left sm:px-4 ${
                      isSelected
                        ? 'border-indigo-400/40 bg-indigo-500/15 ring-2 ring-indigo-400/40'
                        : highlighted
                          ? 'border-indigo-400/40 bg-indigo-500/15'
                          : 'border-slate-100 bg-white'
                    }`}
                  >
                    <span className="flex w-8 shrink-0 justify-center">
                      {entry.rank <= 3 ? (
                        <Crown
                          className={`h-5 w-5 ${crownClass(entry.rank)}`}
                          aria-label={`Rank ${entry.rank}`}
                        />
                      ) : (
                        <span className="text-sm font-semibold text-slate-400">
                          {entry.rank}
                        </span>
                      )}
                    </span>
                    <Avatar
                      name={entry.fullName}
                      url={entry.avatarUrl}
                      size="h-10 w-10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {entry.fullName}
                        {entry.isCurrentUser ? (
                          <span className="ml-2 text-xs font-semibold text-indigo-300">
                            You
                          </span>
                        ) : null}
                      </p>
                      {profilePath ? (
                        <Link
                          to={profilePath}
                          onClick={(event) => event.stopPropagation()}
                          className="text-xs text-slate-400 hover:text-indigo-300"
                        >
                          @{entry.handle}
                        </Link>
                      ) : (
                        <p className="text-xs text-slate-400">Student</p>
                      )}
                    </div>
                    {sort === 'boosts' ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-900">
                        <Zap className="h-4 w-4 text-indigo-400" aria-hidden />
                        {(entry.boostCount ?? 0).toLocaleString()}{' '}
                        {(entry.boostCount ?? 0) === 1 ? 'Boost' : 'Boosts'}
                      </span>
                    ) : sort === 'ranks' ? (
                      <CefrRankHint
                        level={cefr}
                        size="sm"
                        canTakePlacement={Boolean(entry.isCurrentUser && !cefr)}
                        onTakePlacement={() =>
                          navigate('/placement', { state: { returnTo: '/study/leaderboard' } })
                        }
                      />
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-900">
                        <Star
                          className="h-4 w-4 fill-amber-400 text-amber-400"
                          aria-hidden
                        />
                        {entry.xp.toLocaleString()} Stars
                      </span>
                    )}
                    {sort !== 'ranks' ? (
                      <CefrRankHint
                        level={cefr}
                        size="sm"
                        canTakePlacement={Boolean(entry.isCurrentUser && !cefr)}
                        onTakePlacement={() =>
                          navigate('/placement', { state: { returnTo: '/study/leaderboard' } })
                        }
                      />
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>

      {student ? (
        <aside
          ref={panelRef}
          className="h-fit overflow-hidden rounded-2xl border border-slate-100 bg-white"
        >
          <div className="relative h-28 bg-gradient-to-br from-indigo-600 via-slate-800 to-slate-950">
            {panelAvatar ? (
              <img
                src={panelAvatar}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-50"
              />
            ) : null}
            <div className="absolute inset-x-0 bottom-0 flex translate-y-1/2 justify-center">
              <Avatar name={panelName} url={panelAvatar} size="h-16 w-16 ring-4 ring-[#1e293b]" />
            </div>
          </div>
          <div className="px-4 pt-12 pb-5 text-center">
            <p className="text-base font-bold text-slate-900">{panelName}</p>
            {panelHandle ? (
              <p className="text-sm text-slate-400">@{panelHandle}</p>
            ) : null}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-100 px-2 py-2">
                <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  Stars
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {panelXp.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 px-2 py-2">
                <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  Daily
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {panelDaily ? '+5' : '0'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 px-2 py-2">
                <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  <Zap className="h-3 w-3" aria-hidden />
                  Boost
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {panelBoosts}
                </p>
              </div>
            </div>
          </div>
        </aside>
      ) : null}
    </section>
  )
}
