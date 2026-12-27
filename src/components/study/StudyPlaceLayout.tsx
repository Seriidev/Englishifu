import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { HiOutlineBars3, HiOutlineXMark } from 'react-icons/hi2'
import StudySidebar from './StudySidebar'
import StudyPlaceHeader from './StudyPlaceHeader'
import StudyMusicPlayer from './StudyMusicPlayer'
import { useAuth } from '../../auth/AuthContext'
import { useTheme } from '../../theme/ThemeContext'
import { syncApiSession } from '../../utils/bookingApi'
import { pollWhenVisible } from '../../utils/pollWhenVisible'
import {
  fetchStudentXpStats,
  subscribeStudentXp,
} from '../../utils/studentXp'

const SIDEBAR_COLLAPSED_KEY = 'englishcore_study_sidebar_collapsed_v1'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export default function StudyPlaceLayout() {
  const { user, refreshUser } = useAuth()
  const { theme } = useTheme()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileRendered, setMobileRendered] = useState(false)
  const [mobileShown, setMobileShown] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)

  const student = user?.role === 'student' ? user : null
  const studentId = student?.id
  const [xp, setXp] = useState(() => student?.xp ?? 0)
  const [boostCount, setBoostCount] = useState(0)
  const [boostedToday, setBoostedToday] = useState(false)
  const [dailyBonusClaimedToday, setDailyBonusClaimedToday] = useState(false)
  const closeMobile = () => setMobileOpen(false)
  const sidebarWidth = collapsed ? 'lg:w-[72px]' : 'lg:w-[240px]'
  const contentPad = collapsed ? 'lg:pl-[72px]' : 'lg:pl-[240px]'
  const ease = 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
  const slide = `transition-[width,padding] ${ease}`

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [collapsed])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (mobileOpen) {
      setMobileRendered(true)
      const frame = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setMobileShown(true))
      })
      return () => window.cancelAnimationFrame(frame)
    }
    setMobileShown(false)
    const timer = window.setTimeout(() => setMobileRendered(false), 500)
    return () => window.clearTimeout(timer)
  }, [mobileOpen])

  useEffect(() => {
    if (!studentId) {
      setXp(0)
      setBoostCount(0)
      setBoostedToday(false)
      setDailyBonusClaimedToday(false)
      return
    }

    let cancelled = false
    let synced = false
    let claimed = false
    const load = async (claim = false) => {
      try {
        if (!synced && student) {
          try {
            await syncApiSession(student)
            synced = true
          } catch {
            /* cookie session may still work */
          }
        }
        const stats = await fetchStudentXpStats({ claim })
        if (cancelled) return
        setXp(stats.xp)
        setBoostCount(stats.boostCount)
        setBoostedToday(stats.boostedToday)
        setDailyBonusClaimedToday(stats.dailyBonusClaimedToday)
        if ((student?.xp ?? 0) !== stats.xp) {
          void refreshUser()
        }
      } catch {
        if (!cancelled && student) setXp(student.xp ?? 0)
      }
    }

    void load(!claimed)
    claimed = true
    const stopPoll = pollWhenVisible(() => void load(false), 60_000)
    const unsubscribe = subscribeStudentXp(() => void load(false), studentId)

    return () => {
      cancelled = true
      stopPoll()
      unsubscribe()
    }
  }, [student, studentId, refreshUser])

  return (
    <div className={`study-place flex min-h-svh min-w-0 bg-slate-50 ${theme === 'dark' ? 'dark' : ''}`}>
      <div
        className={`z-40 hidden overflow-visible lg:fixed lg:inset-y-0 lg:flex lg:flex-col ${slide} ${sidebarWidth}`}
      >
        <StudySidebar
          activePath={location.pathname}
          collapsed={collapsed}
          onMenuClick={() => setCollapsed((value) => !value)}
        />
      </div>

      {mobileRendered ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className={`absolute inset-0 bg-slate-900/40 transition-opacity ${ease} ${mobileShown ? 'opacity-100' : 'opacity-0'}`}
            aria-label="Close sidebar"
            onClick={closeMobile}
          />
          <div
            className={`absolute inset-y-0 left-0 flex w-[240px] shadow-xl transition-transform ${ease} ${
              mobileShown ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <StudySidebar
              activePath={location.pathname}
              onMenuClick={closeMobile}
              onNavigate={closeMobile}
            />
          </div>
        </div>
      ) : null}

      <div className={`flex min-w-0 flex-1 flex-col ${slide} ${contentPad}`}>
        <header className="study-header sticky top-0 z-30 border-b border-slate-100 bg-slate-50/95 backdrop-blur">
          <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-white lg:hidden"
              aria-label="Open menu"
            >
              {mobileOpen ? (
                <HiOutlineXMark className="h-6 w-6" />
              ) : (
                <HiOutlineBars3 className="h-6 w-6" />
              )}
            </button>
            <StudyPlaceHeader
              fullName={student?.fullName ?? user?.fullName ?? 'Student'}
              cefrLevel={student?.cefrLevel}
              xp={xp}
              boostCount={boostCount}
              boostedToday={boostedToday}
              dailyBonusClaimedToday={dailyBonusClaimedToday}
            />
          </div>
          <StudyMusicPlayer />
        </header>

        <div className="mx-auto w-full min-w-0 max-w-7xl flex-1 overflow-x-clip px-3 py-5 sm:px-6 sm:py-8">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
