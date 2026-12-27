import { useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Download, RotateCcw, UserPlus } from 'lucide-react'
import {
  loadFullTestResult,
  type FullTestResult,
  type FullTestSection,
} from '../../scoring/overallScoring'
import { buildStudyRoadmap, rankedSections } from '../../scoring/studyRoadmap'
import { downloadResultsPDF } from '../../utils/pdfExport'
import { returnToFromState } from '../../utils/sectionReturn'
import { AiCoachPanel, SectionBreakdown, WeakAreasPanel } from './ResultsInsights'
import { useAuth } from '../../auth/AuthContext'
import { useLanguage } from '../../i18n/LanguageContext'

const SECTION_KEYS = ['reading', 'listening', 'speaking', 'writing'] as const

const SECTION_LABEL: Record<FullTestSection, string> = {
  reading: 'Reading',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}

export default function ResultsScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { t } = useLanguage()

  const returnTo = returnToFromState(location.state)
  const backLabel = returnTo === '/study' ? 'Back to dashboard' : 'Back to Hub'
  const loggedInStudent = user?.role === 'student'

  const result = useMemo(() => {
    const fromState = (location.state as { result?: FullTestResult } | null)?.result
    return fromState ?? loadFullTestResult(user?.id)
  }, [location.state, user?.id])

  const roadmap = useMemo(
    () => (result ? buildStudyRoadmap(result, Boolean(loggedInStudent)) : []),
    [result, loggedInStudent],
  )

  if (!result) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#f7f9fc] px-6">
        <div className="max-w-md rounded-3xl border bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-ink">No results yet</h1>
          <p className="mt-2 text-sm text-muted">
            Complete a full test to see your score report here.
          </p>
          <button
            type="button"
            onClick={() => navigate(returnTo)}
            className="mt-6 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
          >
            {backLabel}
          </button>
        </div>
      </div>
    )
  }

  const completedLabel = new Date(result.completedAt).toLocaleString()
  const weakSections = rankedSections(result).filter((item) => item.band < 4)

  return (
    <div className="min-h-svh bg-[#f7f9fc]">
      <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <button
          type="button"
          onClick={() => navigate(returnTo)}
          className="text-sm font-semibold text-brand hover:underline"
        >
          ← {backLabel}
        </button>

        <div className="mt-6 text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">
            Full Test Results
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Your score report
          </h1>
          <p className="mt-2 text-sm text-muted">
            {completedLabel} · {result.testDurationMinutes} min
          </p>
        </div>

        <div className="mt-8 rounded-3xl border border-brand/15 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-muted">Overall Band Score</p>
          <p className="mt-2 text-6xl font-bold tracking-tight text-brand">
            {result.overallBandScore.toFixed(1)}
          </p>
          <p className="mt-2 text-lg font-semibold text-ink">
            CEFR {result.cefr}
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {SECTION_KEYS.map((key) => {
            const score = result[key]
            return (
              <div
                key={key}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-bold tracking-wide text-brand uppercase">
                  {key}
                </p>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold text-ink">
                      {score.bandScore.toFixed(1)}
                    </p>
                    <p className="text-xs text-muted">Band</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-ink">{score.rawScore}</p>
                    <p className="text-xs text-muted">Raw</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <section className="mt-8 rounded-3xl border border-rose-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-ink">{t('results.weakTitle')}</h2>
          {weakSections.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">{t('results.weakNone')}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-slate-600">{t('results.weakBody')}</p>
              <ul className="mt-4 space-y-2">
                {weakSections.map((item) => (
                  <li
                    key={item.section}
                    className="flex items-center justify-between rounded-2xl bg-rose-50 px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-ink">
                      {SECTION_LABEL[item.section]}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-rose-600">
                      Band {item.band.toFixed(1)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {(result.aiReport || SECTION_KEYS.some((key) => result[key].details)) && (
          <div className="mt-8 space-y-6">
            {result.aiReport && <AiCoachPanel report={result.aiReport} />}
            <WeakAreasPanel result={result} />
            <SectionBreakdown result={result} />
          </div>
        )}

        <section className="mt-8 rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-ink">{t('results.roadmapTitle')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {t('results.roadmapBody')}
          </p>
          <ol className="mt-5 space-y-3">
            {roadmap.map((step, index) => (
              <li
                key={step.id}
                className="rounded-2xl border border-gray-100 bg-slate-50/80 p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {t(step.titleKey, step.vars)}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {t(step.bodyKey, step.vars)}
                    </p>
                    <Link
                      to={step.href}
                      className="mt-2 inline-flex text-sm font-semibold text-brand hover:underline"
                    >
                      {t('results.openStep')}
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {!user && (
          <p className="mt-8 text-center text-sm text-slate-600">
            {t('results.registerHint')}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!user && (
            <Link
              to="/signup/student"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
            >
              <UserPlus className="h-4 w-4" aria-hidden />
              {t('results.register')}
            </Link>
          )}
          {loggedInStudent && (
            <Link
              to="/study"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
            >
              {t('results.openStudy')}
            </Link>
          )}
          <button
            type="button"
            onClick={() => downloadResultsPDF(result)}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-600 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
          >
            <Download className="h-4 w-4" aria-hidden />
            {t('results.downloadPdf')}
          </button>
          {!user && (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
            >
              {t('results.login')}
            </Link>
          )}
          <button
            type="button"
            onClick={() => navigate('/full-test', { state: { returnTo } })}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            {t('results.retake')}
          </button>
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          Practice simulation only — not an official ETS TOEFL score report.
        </p>
      </div>
    </div>
  )
}
