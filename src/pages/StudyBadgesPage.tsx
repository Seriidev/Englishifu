import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  BookOpen,
  Check,
  Crown,
  Gem,
  Lock,
  MessageCircle,
  Rocket,
  Trophy,
  Zap,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import {
  buildBadgeViews,
  fetchSpeakingClubJoined,
  markSpeakingClubJoined,
  type BadgeView,
} from '../utils/badgeProgress'
import { fetchStudentXpStats } from '../utils/studentXp'

function FirstStepsIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden>
      <path
        d="M24 3.2 42 13.4v21.2L24 44.8 6 34.6V13.4L24 3.2Z"
        fill="currentColor"
        opacity="0.28"
      />
      <path d="M24 9.2 37.2 16.7v14.6L24 38.8 10.8 31.3V16.7L24 9.2Z" fill="currentColor" />
      <path
        d="m24 16.4 1.7 4.7h5l-4 3 1.5 4.8L24 26.1l-4.2 2.8 1.5-4.8-4-3h5L24 16.4Z"
        fill="#ffffff"
      />
    </svg>
  )
}

const BADGE_ICONS: Record<string, ReactNode> = {
  'first-steps': <FirstStepsIcon />,
  'knowledge-seeker': <BookOpen className="h-8 w-8" strokeWidth={1.7} />,
  'speaking-star': <MessageCircle className="h-8 w-8" strokeWidth={1.7} />,
  'quick-learner': <Zap className="h-8 w-8 fill-current" strokeWidth={1.7} />,
  'top-student': <Crown className="h-8 w-8" strokeWidth={1.7} />,
  'fluent-speaker': <Rocket className="h-8 w-8" strokeWidth={1.7} />,
  'grammar-master': <Gem className="h-8 w-8" strokeWidth={1.7} />,
  'english-pro': <Crown className="h-8 w-8" strokeWidth={1.7} />,
}

const BADGE_TONES: Record<string, string> = {
  'first-steps':
    'bg-[#efeaff] text-[#7c6cf0] dark:bg-violet-500/20 dark:text-violet-200',
  'knowledge-seeker':
    'bg-[#e8f3ff] text-[#4f8df7] dark:bg-sky-500/20 dark:text-sky-300',
  'speaking-star':
    'bg-[#efeaff] text-[#7c6cf0] dark:bg-violet-500/20 dark:text-violet-200',
  'quick-learner':
    'bg-[#fff6db] text-[#f5b942] dark:bg-amber-400/15 dark:text-amber-300',
  'top-student':
    'bg-[#efeaff] text-[#7c6cf0] dark:bg-violet-500/20 dark:text-violet-200',
  'fluent-speaker':
    'bg-[#efeaff] text-[#7c6cf0] dark:bg-violet-500/20 dark:text-violet-200',
  'grammar-master':
    'bg-[#e8f3ff] text-[#4f8df7] dark:bg-sky-500/20 dark:text-sky-300',
  'english-pro':
    'bg-[#fff6db] text-[#f5b942] dark:bg-amber-400/15 dark:text-amber-300',
}

function BadgeCard({ badge }: { badge: BadgeView }) {
  const inProgress = !badge.unlocked && badge.current > 0
  const active = badge.unlocked || inProgress
  const percent = Math.round((badge.current / badge.goal) * 100)

  return (
    <article className="relative flex min-h-[13.75rem] flex-col items-center rounded-[1.4rem] border border-[#eef1f6] bg-[#ffffff] px-4 py-5 text-center shadow-[0_12px_28px_-22px_rgba(79,70,229,0.5)] dark:border-white/10 dark:bg-[#1e293b] dark:shadow-none">
      <span className="relative mt-1 inline-flex">
        <span
          className={`flex h-[4.35rem] w-[4.35rem] items-center justify-center rounded-full ${
            active
              ? BADGE_TONES[badge.id]
              : 'bg-[#eef1f6] text-[#94a3b8] dark:bg-white/8 dark:text-slate-400'
          }`}
        >
          {BADGE_ICONS[badge.id]}
        </span>
        {badge.unlocked ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#7c6cf0] text-white shadow-sm">
            <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
          </span>
        ) : inProgress ? null : (
          <span className="absolute -top-1 -right-1 text-[#c5cdd8] dark:text-slate-500">
            <Lock className="h-3.5 w-3.5" aria-hidden />
          </span>
        )}
      </span>

      <h3 className="mt-3 text-[15px] font-bold text-slate-900 dark:text-white">
        {badge.title}
      </h3>
      <p className="mt-1 min-h-[2.4rem] text-xs leading-snug text-slate-500 dark:text-slate-400">
        {badge.description}
      </p>

      {badge.unlocked ? (
        <span className="mt-auto rounded-full bg-[#efeaff] px-3 py-1 text-[11px] font-semibold text-[#7c6cf0] dark:bg-indigo-500/20 dark:text-indigo-200">
          Unlocked
        </span>
      ) : (
        <div className="mt-auto flex w-full items-center gap-2 pt-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eceff5] dark:bg-white/10">
            <div
              className={`h-full rounded-full ${
                inProgress ? 'bg-[#7c6cf0]' : 'bg-[#d5dbe6] dark:bg-white/20'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-medium text-slate-400">
            {badge.current}/{badge.goal}
          </span>
        </div>
      )}
    </article>
  )
}

export default function StudyBadgesPage() {
  const { user } = useAuth()
  const student = user?.role === 'student' ? user : null
  const [xp, setXp] = useState(student?.xp ?? 0)
  const [speakingClubJoined, setSpeakingClubJoined] = useState(false)

  useEffect(() => {
    setXp(student?.xp ?? 0)
  }, [student?.xp])

  useEffect(() => {
    if (!student?.id) return
    let cancelled = false
    void fetchStudentXpStats()
      .then((stats) => {
        if (!cancelled) setXp(stats.xp)
      })
      .catch(() => {
        if (!cancelled) setXp(student.xp ?? 0)
      })
    void fetchSpeakingClubJoined()
      .then((joined) => {
        if (cancelled) return
        if (joined) markSpeakingClubJoined(student.id)
        setSpeakingClubJoined(joined)
      })
      .catch(() => {
        if (!cancelled) setSpeakingClubJoined(false)
      })
    return () => {
      cancelled = true
    }
  }, [student?.id, student?.xp])

  const badges = useMemo(
    () =>
      buildBadgeViews({
        userId: student?.id ?? null,
        cefrLevel: student?.cefrLevel,
        placementCompletedAt: student?.placementCompletedAt,
        xp,
        speakingClubJoined,
      }),
    [
      speakingClubJoined,
      student?.cefrLevel,
      student?.id,
      student?.placementCompletedAt,
      xp,
    ],
  )

  return (
    <section>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#efeaff] text-[#7c6cf0] dark:bg-indigo-500/20 dark:text-indigo-200">
          <Trophy className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Badges
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Achievements unlocked from your learning journey.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {badges.map((badge) => (
          <BadgeCard key={badge.id} badge={badge} />
        ))}
      </div>
    </section>
  )
}
