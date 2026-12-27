import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  LogOut,
  Pencil,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { useTheme } from '../../theme/ThemeContext'
import BrandMark from '../shared/BrandMark'
import {
  mockStudentLearningStats,
} from '../../mocks/studentProfileMock'
import type { PublicStudent } from '../../types/user'
import {
  dashboardPathForRole,
  findStudentByHandle,
  studentPublicProfilePath,
} from '../../utils/authStorage'
import { fileToAvatarDataUrl } from '../../utils/avatarUpload'
import BookingsList from '../study/BookingsList'
import ReferralWidget from '../study/ReferralWidget'
import AccountPanel from './AccountPanel'
import AvatarUpload from './AvatarUpload'
import CefrRankHint from './CefrRankHint'
import ProfileTabs, { type ProfileTabId } from './ProfileTabs'
import StatCard from './StatCard'

function tabFromSearch(value: string | null, isOwner: boolean): ProfileTabId {
  if (!isOwner) return 'learning'
  if (value === 'bookings' || value === 'account') return value
  return 'learning'
}

export default function StudentProfilePage() {
  const { handle = '' } = useParams()
  const { user, logout, updateStudent, isLoading: authLoading } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const shell = `landing-shell study-place min-h-svh ${theme === 'dark' ? 'dark' : ''}`
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [stored, setStored] = useState<PublicStudent | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)

  const routeHandle = handle.replace(/^@/, '').trim().toLowerCase()
  const isOwnRoute =
    user?.role === 'student' && user.handle.toLowerCase() === routeHandle

  useEffect(() => {
    if (isOwnRoute) {
      setStored(null)
      setProfileLoading(false)
      return
    }
    let cancelled = false
    setProfileLoading(true)
    void findStudentByHandle(routeHandle).then((found) => {
      if (cancelled) return
      setStored(found?.role === 'student' ? found : null)
      setProfileLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [routeHandle, isOwnRoute])

  const profile: PublicStudent | null = isOwnRoute
    ? (user as PublicStudent)
    : stored

  if (authLoading || profileLoading) {
    return (
      <div className={`${shell} flex items-center justify-center text-sm text-muted`}>
        Loading…
      </div>
    )
  }

  if (!profile) {
    return (
      <div className={`${shell} flex flex-col items-center justify-center px-6 text-center`}>
        <h1 className="text-2xl font-bold text-ink">Profile not found</h1>
        <p className="mt-2 text-muted">
          We couldn&apos;t find a student for @{handle.replace(/^@/, '')}.
        </p>
        <Link
          to={user ? dashboardPathForRole(user.role, user) : '/'}
          className="mt-6 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
        >
          Back home
        </Link>
      </div>
    )
  }

  const isOwner =
    user?.role === 'student' &&
    user.handle.toLowerCase() === profile.handle.toLowerCase()
  const tab = tabFromSearch(searchParams.get('tab'), isOwner)
  const setTab = (next: ProfileTabId) => {
    if (next === 'learning') {
      setSearchParams({}, { replace: true })
      return
    }
    setSearchParams({ tab: next }, { replace: true })
  }

  if (!profile.isPublicProfile && !isOwner) {
    return (
      <div className={`${shell} flex flex-col items-center justify-center px-6 text-center`}>
        <h1 className="text-2xl font-bold text-ink">This profile is private</h1>
        <p className="mt-2 text-muted">
          The owner has turned off public visibility.
        </p>
        <Link
          to={user ? dashboardPathForRole(user.role, user) : '/'}
          className="mt-6 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
        >
          Back home
        </Link>
      </div>
    )
  }

  const stats = mockStudentLearningStats(profile.id)
  const displayName = profile.fullName
  const cefrLevel = profile.cefrLevel
  const needsPlacement = isOwner && !cefrLevel

  const onAvatarChange = async (file: File) => {
    if (!isOwner || !user || user.role !== 'student') return
    setAvatarError(null)
    try {
      const avatarUrl = await fileToAvatarDataUrl(file)
      const result = await updateStudent({
        fullName: user.fullName,
        handle: user.handle,
        city: user.city,
        headline: user.headline,
        summary: user.summary,
        avatarUrl,
        isPublicProfile: user.isPublicProfile,
      })
      if (!result.ok) setAvatarError(result.error)
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Upload failed')
    }
  }

  const live = profile
  const homePath = user ? dashboardPathForRole(user.role, user) : '/'

  return (
    <div className={shell}>
      <header className="border-b border-[#c7d7f5]/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to={homePath} className="text-ink">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to={homePath}
              className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
            >
              Back home
            </Link>
            {isOwner ? (
              <button
                type="button"
                onClick={() => {
                  void logout().then(() => navigate('/', { replace: true }))
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                Log out
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {needsPlacement ? (
          <div className="mb-6 overflow-hidden rounded-3xl border border-brand/20 bg-gradient-to-r from-brand-light/80 to-white p-5 shadow-sm sm:p-6 dark:border-indigo-300/25 dark:from-indigo-500/30 dark:to-[#1e293b]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
                  <ClipboardList className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-base font-bold text-ink">
                    Take your Placement Test
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    Get your CEFR rank badge (A1–C2) — about 5 minutes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('/placement', {
                    state: {
                      returnTo: studentPublicProfilePath(live.handle),
                    },
                  })
                }
                className="shrink-0 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
              >
                Start Placement Test
              </button>
            </div>
          </div>
        ) : null}

        <section className="p-5 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-1 gap-4 sm:gap-5">
              <AvatarUpload
                currentAvatarUrl={live.avatarUrl}
                onAvatarChange={(file) => void onAvatarChange(file)}
                editable={isOwner}
                displayName={displayName}
                size="lg"
              />
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {live.fullName}
                  </h1>
                  <CefrRankHint
                    level={cefrLevel}
                    size="lg"
                    canTakePlacement={isOwner && !cefrLevel}
                    onTakePlacement={() =>
                      navigate('/placement', {
                        state: {
                          returnTo: studentPublicProfilePath(live.handle),
                        },
                      })
                    }
                  />
                </div>
                <p className="mt-0.5 text-sm font-semibold text-brand">
                  @{live.handle}
                </p>
                <p className="mt-1.5 text-sm text-muted">
                  {live.city || 'Student on Englishcore'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                    {(live.xp ?? 0).toLocaleString()} Stars
                  </div>
                </div>
                {live.summary ? (
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/90 sm:text-[15px]">
                    {live.summary}
                  </p>
                ) : isOwner ? (
                  <p className="mt-3 text-sm text-muted">
                    Add a short summary so others know what you&apos;re working
                    on.{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/profile/edit')}
                      className="font-semibold text-brand hover:underline"
                    >
                      Edit Profile
                    </button>
                  </p>
                ) : null}
                {avatarError ? (
                  <p className="mt-2 text-xs font-medium text-red-600">
                    {avatarError}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
              {isOwner ? (
                <>
                  <ReferralWidget variant="button" />
                  <button
                    type="button"
                    onClick={() => navigate('/profile/edit')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Edit Profile
                  </button>
                </>
              ) : null}
            </div>
          </div>

          <div className="mt-8">
            <ProfileTabs
              active={tab}
              onChange={setTab}
              showAccount={isOwner}
              showBookings={isOwner}
            />

            <div className="mt-5" role="tabpanel">
              {tab === 'learning' ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard
                    icon={BookOpen}
                    value={stats.learningHours}
                    label="Learning Hours"
                  />
                  <StatCard
                    icon={Pencil}
                    value={stats.coursesCompleted}
                    label="Courses Completed"
                  />
                  <StatCard
                    icon={FlaskConical}
                    value={stats.practiceCompleted}
                    label="Practice Completed"
                  />
                  <StatCard
                    icon={CheckCircle2}
                    value={stats.testsCompleted}
                    label="Tests Completed"
                  />
                </div>
              ) : null}
              {tab === 'bookings' && isOwner ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    Lesson requests and accepted lessons. Times are shown in your
                    local timezone.
                  </p>
                  <BookingsList
                    role="student"
                    emptyHint="You have no upcoming tutor lessons. Book a slot from Find a Tutor."
                  />
                </div>
              ) : null}
              {tab === 'account' && isOwner ? (
                <AccountPanel user={live} />
              ) : null}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

