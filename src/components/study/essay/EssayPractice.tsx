import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { downloadEssayDocx } from '../../../utils/essayDocx'
import { useAuth } from '../../../auth/AuthContext'
import { useLanguage } from '../../../i18n/LanguageContext'
import { recordExercise } from '../../../utils/badgeProgress'
import SectionTitleHint from '../SectionTitleHint'
import { scoreWritingWithAI } from '../../../scoring/writingScoring'
import type { WritingRubricScore } from '../../../types/aiRubric'

const LINE = 36

type EssayKind = 'argumentative' | 'motivational'

interface EssaySection {
  id: string
  title: string
  lines: number
  tips: string[]
}

interface EssayDraft {
  title: string
  sections: Record<string, string>
}

const ARGUMENTATIVE: EssaySection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    lines: 4,
    tips: [
      'Start with a hook: a fact, question, or anecdote.',
      'Provide brief context for the topic.',
      'End with a clear thesis and your position.',
      'Preview your main supporting reasons.',
    ],
  },
  {
    id: 'argument-1',
    title: 'Argument 1',
    lines: 4,
    tips: [
      'Start with a clear topic sentence.',
      'Use a real example, fact, or short story.',
      'Explain how it supports your thesis.',
      'Link back to your main point.',
    ],
  },
  {
    id: 'argument-2',
    title: 'Argument 2',
    lines: 4,
    tips: [
      'Make a different point from Argument 1.',
      'Use a new example or source.',
      'Explain the connection to your thesis.',
      'Keep your ideas logical and clear.',
    ],
  },
  {
    id: 'argument-3',
    title: 'Argument 3',
    lines: 3,
    tips: [
      'Present a counterargument fairly.',
      'Reply why your position is stronger.',
      'Use logical reasons, not just opinion.',
    ],
  },
  {
    id: 'conclusion',
    title: 'Conclusion',
    lines: 4,
    tips: [
      'Restate your thesis in different words.',
      'Summarize your key reasons briefly.',
      'End with a strong final thought.',
    ],
  },
]

const MOTIVATIONAL: EssaySection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    lines: 4,
    tips: [
      'Start with a moment the reader can picture.',
      'Say who or what the essay is about.',
      'Show why the goal matters.',
      'Keep the opening short and clear.',
    ],
  },
  {
    id: 'challenge',
    title: 'Challenge',
    lines: 4,
    tips: [
      'Name one clear obstacle.',
      'Use a real moment, not a general statement.',
      'Show the feeling through details.',
      'Make the stakes easy to understand.',
    ],
  },
  {
    id: 'turning-point',
    title: 'Turning point',
    lines: 4,
    tips: [
      'Focus on one turning point.',
      'Use action verbs and specific details.',
      'Show the change, do not only tell it.',
      'Keep this paragraph moving forward.',
    ],
  },
  {
    id: 'lesson',
    title: 'Lesson',
    lines: 3,
    tips: [
      'State the lesson in one clear sentence.',
      'Connect it to a real result.',
      'Make the lesson specific to this story.',
    ],
  },
  {
    id: 'conclusion',
    title: 'Conclusion',
    lines: 3,
    tips: [
      'Restate the lesson in fresh words.',
      'End on a concrete image or result.',
      'Keep the last line strong and short.',
    ],
  },
]

const TEMPLATES: Record<EssayKind, EssaySection[]> = {
  argumentative: ARGUMENTATIVE,
  motivational: MOTIVATIONAL,
}

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function essayPrompt(kind: EssayKind, template: EssaySection[]) {
  const parts = template.map((section) => section.title).join(', ')
  if (kind === 'argumentative') {
    return `Write an argumentative essay with a clear thesis and supporting reasons. Sections: ${parts}.`
  }
  return `Write a motivational essay with a real story, a challenge, a turning point, and a lesson. Sections: ${parts}.`
}

function essayResponse(
  title: string,
  template: EssaySection[],
  sections: Record<string, string>,
) {
  return [
    `Title: ${title.trim() || '(no title)'}`,
    ...template.map((section) => {
      const text = (sections[section.id] ?? '').trim()
      return `${section.title}:\n${text || '(empty)'}`
    }),
  ].join('\n\n')
}

function fileSlug(title: string, kind: EssayKind) {
  const base = title.trim() || `${kind}-essay`
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug || kind}.docx`
}

function RuledArea({
  id,
  label,
  minLines,
  value,
  onChange,
}: {
  id: string
  label: string
  minLines: number
  value: string
  onChange: (value: string) => void
}) {
  const mirror = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState(minLines)
  const shown = value.endsWith('\n') ? `${value} ` : value || ' '

  useLayoutEffect(() => {
    const height = mirror.current?.scrollHeight ?? minLines * LINE
    const next = Math.max(minLines, Math.round(height / LINE))
    setLines((current) => (current === next ? current : next))
  }, [minLines, shown])

  return (
    <div className="relative mt-3">
      <div
        ref={mirror}
        aria-hidden
        className="invisible whitespace-pre-wrap break-words"
        style={{ lineHeight: `${LINE}px`, minHeight: minLines * LINE }}
      >
        {shown}
      </div>
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {Array.from({ length: lines }, (_, index) => (
          <div key={index} className="essay-rule" style={{ height: LINE }} />
        ))}
      </div>
      <textarea
        id={id}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        className="essay-line absolute inset-0 h-full w-full resize-none bg-transparent outline-none"
        style={{ lineHeight: `${LINE}px` }}
      />
    </div>
  )
}

function WritingTipsToggle({
  sectionId,
  open,
  onToggle,
}: {
  sectionId: string
  open: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={`essay-tips-${sectionId}`}
      aria-label="Writing tips"
      className="essay-tips-toggle inline-flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold"
    >
      !
    </button>
  )
}

function WritingTipsPanel({
  sectionId,
  tips,
  onClose,
}: {
  sectionId: string
  tips: string[]
  onClose: () => void
}) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (
        target instanceof Element &&
        target.closest(`[aria-controls="essay-tips-${sectionId}"]`)
      ) {
        return
      }
      onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose, sectionId])

  return (
    <aside
      ref={rootRef}
      id={`essay-tips-${sectionId}`}
      className="essay-tips mt-3 max-w-xl rounded-2xl px-4 py-3.5"
    >
      <p className="text-sm font-bold">Writing tips</p>
      <ul className="mt-2.5 space-y-1.5">
        {tips.map((tip) => (
          <li key={tip} className="flex gap-2 text-sm leading-snug">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

function EssayCoachPanel({
  kind,
  words,
  written,
  checking,
  error,
  score,
  submitted,
}: {
  kind: EssayKind
  words: number
  written: Array<EssaySection & { text: string }>
  checking: boolean
  error: string | null
  score: WritingRubricScore | null
  submitted: boolean
}) {
  return (
    <aside className="essay-coach rounded-[28px] bg-white p-5 lg:sticky lg:top-24">
      <p className="text-sm font-bold text-slate-900">Where it is weak</p>
      <p className="mt-1 text-sm text-slate-500">
        {kind === 'argumentative'
          ? 'After review, the coach writes the weak spots in this argumentative essay.'
          : 'After review, the coach writes the weak spots in this motivational essay.'}
      </p>

      {!submitted && !checking ? (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600">
          Write the essay, then tap Submit for review. Notes about thesis, support, grammar, and thin paragraphs will appear here.
        </p>
      ) : null}

      {checking ? (
        <div className="mt-5 flex items-center gap-3 text-sm text-slate-600">
          <span
            className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"
            aria-hidden
          />
          Checking your essay…
        </div>
      ) : null}

      {submitted && !checking && words === 0 ? (
        <p className="mt-4 text-sm text-slate-600">
          The lines are still empty. Write your essay, then submit again.
        </p>
      ) : null}

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

      {submitted && !checking && words > 0 ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-500">
            {words} word{words === 1 ? '' : 's'}
            {score ? ` · Band ${score.overallBand.toFixed(1)}` : ''}
          </p>

          {score ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['Grammar', score.grammar],
                    ['Vocabulary', score.vocabulary],
                    ['Organization', score.organization],
                    ['Task', score.taskAchievement],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 px-3 py-2 text-center">
                    <p className="text-lg font-bold text-slate-900">{value}</p>
                    <p className="text-[11px] text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm leading-relaxed text-slate-800">{score.feedback}</p>
              {(score.coaching ?? []).length > 0 ? (
                <div className="space-y-2.5">
                  {score.coaching.map((note, index) => (
                    <div key={`${note.focus}-${index}`} className="rounded-2xl bg-indigo-50 px-3.5 py-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                        {note.focus}
                      </p>
                      {note.quote ? (
                        <p className="mt-1 text-sm italic text-slate-600">“{note.quote}”</p>
                      ) : null}
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">{note.advice}</p>
                    </div>
                  ))}
                </div>
              ) : null}
              {(score.improvements ?? []).length > 0 ? (
                <ul className="space-y-1.5">
                  {score.improvements.map((item) => (
                    <li key={item} className="flex gap-2 text-sm leading-snug text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}

          <ul className="space-y-1.5">
            {written.map((section) => (
              <li key={section.id} className="flex items-center gap-2 text-sm text-slate-700">
                <Check
                  className={`h-3.5 w-3.5 shrink-0 ${
                    section.text ? 'text-emerald-500' : 'text-slate-300'
                  }`}
                  aria-hidden
                />
                {section.title}
                {section.text ? '' : ' — still empty'}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  )
}

export default function EssayPractice() {
  const { user } = useAuth()
  const { lang } = useLanguage()
  const [kind, setKind] = useState<EssayKind>('argumentative')
  const [drafts, setDrafts] = useState<Record<EssayKind, EssayDraft>>({
    argumentative: { title: '', sections: {} },
    motivational: { title: '', sections: {} },
  })
  const [reviewed, setReviewed] = useState<EssayKind | null>(null)
  const [openTipsId, setOpenTipsId] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [scores, setScores] = useState<Record<EssayKind, WritingRubricScore | null>>({
    argumentative: null,
    motivational: null,
  })
  const recordedKinds = useRef<Set<EssayKind>>(new Set())

  const template = TEMPLATES[kind]
  const draft = drafts[kind]
  const showReview = reviewed === kind
  const written = template.map((section) => ({
    ...section,
    text: (draft.sections[section.id] ?? '').trim(),
  }))
  const words = wordCount(
    [draft.title, ...written.map((section) => section.text)].join(' '),
  )

  const setTitle = (title: string) => {
    setDrafts((prev) => ({ ...prev, [kind]: { ...prev[kind], title } }))
  }

  const setSection = (id: string, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [kind]: {
        ...prev[kind],
        sections: { ...prev[kind].sections, [id]: value },
      },
    }))
  }

  const saveEssay = () => {
    downloadEssayDocx({
      fileName: fileSlug(draft.title, kind),
      title: draft.title,
      sections: template.map((section) => ({
        title: section.title,
        text: draft.sections[section.id] ?? '',
      })),
    })
  }

  const submitForReview = async () => {
    setReviewed(kind)
    setReviewError(null)
    if (words === 0) {
      setScores((prev) => ({ ...prev, [kind]: null }))
      return
    }
    if (!recordedKinds.current.has(kind)) {
      recordedKinds.current.add(kind)
      recordExercise(user?.id, 'essay')
    }
    setChecking(true)
    try {
      const score = await scoreWritingWithAI(
        kind === 'argumentative' ? 'argumentative-essay' : 'motivational-essay',
        essayPrompt(kind, template),
        essayResponse(draft.title, template, draft.sections),
        lang,
      )
      setScores((prev) => ({ ...prev, [kind]: score }))
    } catch (err) {
      setScores((prev) => ({ ...prev, [kind]: null }))
      setReviewError(
        err instanceof Error ? err.message : 'Could not check this essay. Try again.',
      )
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="space-y-4">
      <SectionTitleHint
        title="Essay"
        hint="Write an argumentative or motivational essay, save it, and submit it for AI review. The coach on the right shows where the writing is weak."
      />
      <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
        {(
          [
            ['argumentative', 'Argumentative essay'],
            ['motivational', 'Motivational essay'],
          ] as const
        ).map(([id, label]) => {
          const active = kind === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (checking) return
                setKind(id)
                setOpenTipsId(null)
                setReviewError(null)
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                active ? 'essay-kind-active' : 'text-slate-500 hover:text-slate-700'
              }`}
              aria-pressed={active}
            >
              {label}
            </button>
          )
        })}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
      <section className="rounded-[28px] bg-white px-4 py-6 sm:px-8 sm:py-8">
        <div>
          <div className="flex items-end gap-3">
            <label
              htmlFor={`essay-title-${kind}`}
              className="essay-label shrink-0 text-lg font-semibold sm:text-xl"
            >
              Title of essay
            </label>
            <div className="relative min-w-0 flex-1">
              <div className="essay-rule" style={{ height: LINE }} aria-hidden />
              <input
                id={`essay-title-${kind}`}
                value={draft.title}
                onChange={(event) => setTitle(event.target.value)}
                className="essay-line absolute inset-0 h-full w-full bg-transparent outline-none"
                style={{ lineHeight: `${LINE}px` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-8">
          {template.map((section) => (
            <div key={`${kind}-${section.id}`}>
              <div className="flex items-center gap-2">
                <h2 className="essay-label text-base font-semibold sm:text-lg">
                  {section.title} :
                </h2>
                <WritingTipsToggle
                  sectionId={`${kind}-${section.id}`}
                  open={openTipsId === section.id}
                  onToggle={() =>
                    setOpenTipsId((current) =>
                      current === section.id ? null : section.id,
                    )
                  }
                />
              </div>
              {openTipsId === section.id ? (
                <WritingTipsPanel
                  sectionId={`${kind}-${section.id}`}
                  tips={section.tips}
                  onClose={() => setOpenTipsId(null)}
                />
              ) : null}
              <RuledArea
                id={`${kind}-${section.id}`}
                label={section.title}
                minLines={section.lines}
                value={draft.sections[section.id] ?? ''}
                onChange={(value) => setSection(section.id, value)}
              />
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={saveEssay}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Save essay
          </button>
          <button
            type="button"
            disabled={checking}
            onClick={() => {
              void submitForReview()
            }}
            className="rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
          >
            {checking ? 'Checking…' : 'Submit for review'}
          </button>
        </div>
      </section>

      <EssayCoachPanel
        kind={kind}
        words={words}
        written={written}
        checking={checking}
        error={reviewError}
        score={scores[kind]}
        submitted={showReview}
      />
      </div>
    </div>
  )
}
