import { useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Check,
  ChevronRight,
  Clock3,
  MessageSquare,
  Zap,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'
import CefrLevelBadge from '../components/profile/CefrLevelBadge'

const PLACEMENT_START_STATE = {
  returnTo: '/study/level-test',
  start: true,
} as const

function PlacementHeroArt() {
  return (
    <div
      className="relative mx-auto flex h-32 w-32 shrink-0 items-center justify-center md:mx-0 md:h-36 md:w-36"
      aria-hidden
    >
      <div className="absolute inset-3 rounded-full bg-indigo-400/15 blur-2xl dark:bg-indigo-400/20" />
      <span className="absolute top-5 left-4 h-2 w-2 rounded-full bg-indigo-400/70 dark:bg-indigo-300/80" />
      <span className="absolute top-10 right-3 h-1.5 w-1.5 rounded-full bg-violet-400/60 dark:bg-violet-300/70" />
      <span className="absolute bottom-8 left-2 h-1.5 w-1.5 rounded-full bg-sky-400/60 dark:bg-sky-300/70" />
      <span className="absolute right-6 bottom-5 h-2 w-2 rounded-full bg-indigo-300/70 dark:bg-indigo-200/60" />
      <div className="relative flex h-[5.5rem] w-[5.5rem] items-center justify-center rounded-[1.6rem] bg-gradient-to-br from-[#e0e7ff] via-[#eef2ff] to-[#ede9fe] shadow-[0_10px_30px_rgba(99,102,241,0.18)] ring-1 ring-[#e0e7ff] sm:h-24 sm:w-24 dark:from-indigo-400/35 dark:via-indigo-500/20 dark:to-violet-600/25 dark:shadow-[0_0_40px_rgba(99,102,241,0.28)] dark:ring-white/10">
        <MessageSquare
          className="h-11 w-11 text-indigo-500 sm:h-12 sm:w-12 dark:text-indigo-100"
          strokeWidth={1.6}
        />
        <span className="absolute -right-1.5 -bottom-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500 text-white shadow-lg shadow-indigo-900/20 ring-2 ring-[#ffffff] dark:shadow-indigo-900/40 dark:ring-[#171a3d]">
          <Check className="h-5 w-5" strokeWidth={2.6} />
        </span>
      </div>
    </div>
  )
}

export default function StudyLevelTestPage() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const navigate = useNavigate()
  const student = user?.role === 'student' ? user : null
  const cefrLevel = student?.cefrLevel

  const startTest = () => {
    navigate('/placement', { state: PLACEMENT_START_STATE })
  }

  const stats = [
    {
      icon: Clock3,
      title: t('placement.statTime'),
      hint: t('placement.statTimeHint'),
    },
    {
      icon: BarChart3,
      title: t('placement.statQuestions'),
      hint: t('placement.statQuestionsHint'),
    },
    {
      icon: Zap,
      title: t('placement.statResults'),
      hint: t('placement.statResultsHint'),
    },
  ]

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-[#e0e7ff] bg-[#ffffff] px-5 py-6 shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)] sm:px-8 sm:py-8 dark:border-indigo-300/20 dark:bg-[#171a3d] dark:text-white dark:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.85)]">
        <div
          className="pointer-events-none absolute -top-16 -left-10 h-48 w-48 rounded-full bg-indigo-200/50 blur-3xl dark:bg-indigo-500/20"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-8 -bottom-20 h-52 w-52 rounded-full bg-violet-200/40 blur-3xl dark:bg-violet-500/15"
          aria-hidden
        />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:gap-8">
          <PlacementHeroArt />

          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem] dark:text-white">
              {t('placement.introTitle')}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 sm:text-[15px] dark:text-indigo-100/75">
              {t('placement.introSubtitle')}
            </p>

            <ul className="mt-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
              {stats.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.title} className="flex min-w-0 items-start gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef2ff] text-[#4f46e5] ring-1 ring-[#e0e7ff] dark:bg-white/8 dark:text-indigo-100 dark:ring-white/10">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 pt-0.5">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-slate-500 dark:text-indigo-100/65">
                        {item.hint}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>

            <button
              type="button"
              onClick={startTest}
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-600 dark:shadow-indigo-950/30 dark:hover:bg-indigo-400"
            >
              {cefrLevel ? t('placement.retake') : t('placement.startTest')}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </section>

      {cefrLevel ? (
        <section className="rounded-2xl border border-slate-100 bg-white px-5 py-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">
            {t('placement.currentLevel')}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CefrLevelBadge level={cefrLevel} size="lg" />
            {student?.placementCompletedAt ? (
              <p className="text-sm text-slate-600">
                {new Date(student.placementCompletedAt).toLocaleDateString()}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-sm">
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('placement.introNote')} {t('placement.levelMeta')}
        </p>
        <p className="mt-1.5 text-sm text-slate-500">{t('placement.levelRange')}</p>
      </section>
    </div>
  )
}
