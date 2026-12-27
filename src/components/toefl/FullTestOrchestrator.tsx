import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import ReadingSection from '../reading/ReadingSection'
import ListeningSection from '../listening/ListeningSection'
import WritingSection from '../writing/WritingSection'
import { SpeakingSection, mockSpeakingConfig } from '../../speaking'
import {
  buildFullTestResult,
  FULL_TEST_ORDER,
  saveFullTestResult,
  type FullTestSection,
  type SectionScore,
} from '../../scoring/overallScoring'
import { registerToeflTryOnce } from '../../utils/toeflTryCounter'
import { saveTestResult } from '../../utils/adminPanelApi'
import { returnToFromState } from '../../utils/sectionReturn'
import LeaveSectionModal from '../shared/LeaveSectionModal'
import { useLanguage } from '../../i18n/LanguageContext'
import { requestTestFeedback } from '../../scoring/testFeedback'
import { useAuth } from '../../auth/AuthContext'

type Phase = 'section' | 'transition' | 'break' | 'analyzing'
type AnalyzingStep = 'scoring' | 'report'

/** Background speaking scoring (ASR + AI per answer) can take a while on slow networks. */
const PENDING_TIMEOUT_MS = 120_000

function settleWithin<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), ms)),
  ])
}

const SECTION_LABEL: Record<FullTestSection, string> = {
  reading: 'Reading',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}

const TRANSITION_SECONDS = 5
const BREAK_SECONDS = 10

export default function FullTestOrchestrator() {
  const navigate = useNavigate()
  const returnTo = returnToFromState(useLocation().state)
  const { t, lang } = useLanguage()
  const { user } = useAuth()
  const [startedAt] = useState(() => Date.now())
  const [analyzingStep, setAnalyzingStep] = useState<AnalyzingStep>('scoring')
  const pendingRef = useRef<Partial<Record<FullTestSection, Promise<SectionScore>>>>({})
  const unmountedRef = useRef(false)
  const [sectionIndex, setSectionIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('section')
  const [countdown, setCountdown] = useState(TRANSITION_SECONDS)
  const [sectionResults, setSectionResults] = useState<
    Partial<Record<FullTestSection, SectionScore>>
  >({})
  const [leaveOpen, setLeaveOpen] = useState(false)
  const resultsRef = useRef(sectionResults)
  resultsRef.current = sectionResults

  useEffect(() => {
    void registerToeflTryOnce()
  }, [])

  useEffect(() => {
    unmountedRef.current = false
    return () => {
      unmountedRef.current = true
    }
  }, [])

  const currentSection = FULL_TEST_ORDER[sectionIndex]
  const nextSection = FULL_TEST_ORDER[sectionIndex + 1]

  const finishTest = useCallback(
    async (provisional: Record<FullTestSection, SectionScore>) => {
      const completedAt = Date.now()
      setPhase('analyzing')
      setAnalyzingStep('scoring')

      const results = { ...provisional }
      await Promise.all(
        FULL_TEST_ORDER.map(async (section) => {
          const pending = pendingRef.current[section]
          if (pending) {
            results[section] = await settleWithin(pending, PENDING_TIMEOUT_MS, provisional[section])
          }
        }),
      )
      if (unmountedRef.current) return

      setAnalyzingStep('report')
      const full = buildFullTestResult(results, startedAt, completedAt)
      const aiReport = await requestTestFeedback(full, lang)
      if (unmountedRef.current) return
      if (aiReport) full.aiReport = aiReport

      saveFullTestResult(full, user?.id)
      void saveTestResult({
        testType: 'full-test',
        overallBandScore: full.overallBandScore,
        sectionScores: {
          reading: full.reading,
          listening: full.listening,
          speaking: full.speaking,
          writing: full.writing,
        },
        completedAt: full.completedAt,
      })
      navigate('/results', { state: { result: full, returnTo }, replace: true })
    },
    [lang, navigate, returnTo, startedAt, user?.id],
  )

  const handleSectionComplete = useCallback(
    (score: SectionScore, final?: Promise<SectionScore>) => {
      const section = FULL_TEST_ORDER[sectionIndex]
      const nextResults = { ...resultsRef.current, [section]: score }
      resultsRef.current = nextResults
      setSectionResults(nextResults)
      if (final) pendingRef.current[section] = final

      if (sectionIndex >= FULL_TEST_ORDER.length - 1) {
        void finishTest(nextResults as Record<FullTestSection, SectionScore>)
        return
      }

      if (section === 'listening') {
        setPhase('break')
        setCountdown(BREAK_SECONDS)
      } else {
        setPhase('transition')
        setCountdown(TRANSITION_SECONDS)
      }
    },
    [finishTest, sectionIndex],
  )

  const advanceFromInterstitial = useCallback(() => {
    setSectionIndex((i) => i + 1)
    setPhase('section')
  }, [])

  useEffect(() => {
    if (phase !== 'transition' && phase !== 'break') return

    if (countdown <= 0) {
      advanceFromInterstitial()
      return
    }

    const id = window.setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [phase, countdown, advanceFromInterstitial])

  const exitToHub = () => setLeaveOpen(true)

  const leaveModal = leaveOpen ? (
    <LeaveSectionModal
      title={t('toefl.leaveTitle')}
      message={t('toefl.leaveBody')}
      onStay={() => setLeaveOpen(false)}
      onLeave={() => navigate(returnTo)}
    />
  ) : null

  const doneCount = Object.keys(sectionResults).length
  const progressLabel = `Section ${Math.min(sectionIndex + 1, 4)} of 4 · ${doneCount}/4 complete`

  if (phase === 'analyzing') {
    const steps: { id: AnalyzingStep; label: string }[] = [
      { id: 'scoring', label: 'Checking your speaking answers and essays' },
      { id: 'report', label: 'Finding your weak areas' },
    ]
    const activeIndex = steps.findIndex((step) => step.id === analyzingStep)
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#f7f9fc] px-6">
        <div
          className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm"
          role="status"
          aria-live="polite"
        >
          <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">Full Test</p>
          <h2 className="mt-3 text-2xl font-bold text-ink">Analyzing your test…</h2>
          <div
            className="mx-auto mt-6 h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-500"
            aria-hidden
          />
          <ul className="mt-6 space-y-2 text-left text-sm">
            {steps.map((step, index) => (
              <li
                key={step.id}
                className={
                  index < activeIndex
                    ? 'text-emerald-600'
                    : index === activeIndex
                      ? 'font-semibold text-ink'
                      : 'text-muted'
                }
              >
                {index < activeIndex ? '✓ ' : index === activeIndex ? '• ' : '○ '}
                {step.label}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-muted">This usually takes under a minute.</p>
        </div>
      </div>
    )
  }

  if (phase === 'break' || phase === 'transition') {
    const title =
      phase === 'break' ? 'Optional short break' : 'Section complete'
    const body =
      phase === 'break'
        ? `Listening is done. Speaking starts in ${countdown} seconds…`
        : `${SECTION_LABEL[currentSection]} complete. Starting ${SECTION_LABEL[nextSection!]} in ${countdown} seconds…`

    return (
      <>
      <div className="flex min-h-svh items-center justify-center bg-[#f7f9fc] px-6">
        <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
          <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">
            Full Test
          </p>
          <h2 className="mt-3 text-2xl font-bold text-ink">{title}</h2>
          <p className="mt-3 text-sm text-muted">{body}</p>
          <p className="mt-6 text-5xl font-bold tabular-nums text-brand">
            {countdown}
          </p>
          <button
            type="button"
            onClick={advanceFromInterstitial}
            className="mt-8 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
          >
            Continue now
          </button>
          <p className="mt-4 text-xs text-muted">{progressLabel}</p>
        </div>
      </div>
      {leaveModal}
      </>
    )
  }

  if (currentSection === 'reading') {
    return (
      <>
        <ReadingSection
          key="full-reading"
          onExit={exitToHub}
          onComplete={handleSectionComplete}
        />
        {leaveModal}
      </>
    )
  }

  if (currentSection === 'listening') {
    return (
      <>
        <ListeningSection
          key="full-listening"
          onExit={exitToHub}
          onComplete={handleSectionComplete}
        />
        {leaveModal}
      </>
    )
  }

  if (currentSection === 'speaking') {
    return (
      <>
        <SpeakingSection
          key="full-speaking"
          config={mockSpeakingConfig}
          onExit={exitToHub}
          onComplete={handleSectionComplete}
        />
        {leaveModal}
      </>
    )
  }

  return (
    <>
      <WritingSection
        key="full-writing"
        onExit={exitToHub}
        onComplete={handleSectionComplete}
      />
      {leaveModal}
    </>
  )
}
