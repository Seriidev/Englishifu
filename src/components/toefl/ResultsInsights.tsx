import { AlertTriangle, CheckCircle2, Sparkles, Target } from 'lucide-react'
import type { FullTestResult } from '../../scoring/overallScoring'
import {
  analyzeSections,
  type AccuracyArea,
  type AiTestReport,
  type InsightSection,
  type SectionDetails,
} from '../../scoring/testInsights'

const SECTION_KEYS: InsightSection[] = ['reading', 'listening', 'speaking', 'writing']

const SECTION_LABEL: Record<InsightSection, string> = {
  reading: 'Reading',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}

const SECTION_CHIP: Record<InsightSection, string> = {
  reading: 'bg-sky-50 text-sky-700',
  listening: 'bg-violet-50 text-violet-700',
  speaking: 'bg-amber-50 text-amber-700',
  writing: 'bg-emerald-50 text-emerald-700',
}

function barColor(ratio: number): string {
  if (ratio < 0.6) return 'bg-rose-500'
  if (ratio < 0.8) return 'bg-amber-500'
  return 'bg-emerald-500'
}

function Bar({ ratio }: { ratio: number }) {
  return (
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full ${barColor(ratio)}`}
        style={{ width: `${Math.max(3, Math.round(ratio * 100))}%` }}
      />
    </div>
  )
}

function SectionChip({ section }: { section: InsightSection }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${SECTION_CHIP[section]}`}>
      {SECTION_LABEL[section]}
    </span>
  )
}

export function AiCoachPanel({ report }: { report: AiTestReport }) {
  return (
    <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
        <Sparkles className="h-5 w-5 text-indigo-500" aria-hidden />
        AI coach summary
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-700">{report.summary}</p>

      {report.weaknesses.length > 0 && (
        <ul className="mt-5 space-y-3">
          {report.weaknesses.map((weakness, index) => (
            <li key={index} className="rounded-2xl bg-rose-50/60 p-4">
              <p className="text-sm font-semibold text-ink">{weakness.area}</p>
              <p className="mt-1 text-sm text-slate-600">{weakness.why}</p>
              <p className="mt-2 text-sm text-indigo-700">{weakness.action}</p>
            </li>
          ))}
        </ul>
      )}

      {report.plan.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-bold text-ink">Your next 2 weeks</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            {report.plan.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

export function WeakAreasPanel({ result }: { result: FullTestResult }) {
  const { weak, strong } = analyzeSections(result)
  if (weak.length === 0 && strong.length === 0) return null

  return (
    <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
        <Target className="h-5 w-5 text-rose-500" aria-hidden />
        Where you're weak
      </h2>

      {weak.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">
          No area is below 60% — keep practicing to push your band higher.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {weak.map((insight) => (
            <li key={insight.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SectionChip section={insight.section} />
                  <span className="text-sm font-semibold text-ink">{insight.label}</span>
                </div>
                <span className="text-sm font-semibold tabular-nums text-rose-600">{insight.value}</span>
              </div>
              <Bar ratio={insight.ratio} />
              {insight.tip && <p className="mt-1.5 text-xs text-slate-600">{insight.tip}</p>}
            </li>
          ))}
        </ul>
      )}

      {strong.length > 0 && (
        <div className="mt-6 border-t border-gray-100 pt-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            Strong areas
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {strong.slice(0, 8).map((insight) => (
              <span
                key={insight.id}
                className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
              >
                {SECTION_LABEL[insight.section]} · {insight.label} · {insight.value}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function AccuracyList({ title, areas }: { title: string; areas: AccuracyArea[] }) {
  if (areas.length === 0) return null
  return (
    <div>
      <p className="text-xs font-bold tracking-wide text-muted uppercase">{title}</p>
      <ul className="mt-2 space-y-2.5">
        {areas.map((area) => {
          const ratio = area.total ? area.correct / area.total : 0
          return (
            <li key={area.id}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-700">{area.label}</span>
                <span className="tabular-nums text-slate-500">
                  {area.correct}/{area.total}
                </span>
              </div>
              <Bar ratio={ratio} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function SectionDetailCard({ section, details }: { section: InsightSection; details: SectionDetails }) {
  const areas = details.areas ?? []
  const byTask = areas.filter((area) => !area.id.includes('.q.'))
  const byQuestion = areas.filter((area) => area.id.includes('.q.'))
  const rubric = details.rubric ?? []

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <SectionChip section={section} />
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <AccuracyList title="By task" areas={byTask} />
        <AccuracyList title="By question type" areas={byQuestion} />
        {rubric.length > 0 && (
          <div>
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Rubric (avg)</p>
            <ul className="mt-2 space-y-2.5">
              {rubric.map((item) => (
                <li key={item.id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-slate-700">{item.label}</span>
                    <span className="tabular-nums text-slate-500">
                      {item.score}/{item.max}
                    </span>
                  </div>
                  <Bar ratio={item.score / item.max} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {(details.feedback?.length ?? 0) > 0 && (
        <div className="mt-5">
          <p className="text-xs font-bold tracking-wide text-muted uppercase">Rater feedback</p>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
            {details.feedback!.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {(details.improvements?.length ?? 0) > 0 && (
        <div className="mt-4">
          <p className="text-xs font-bold tracking-wide text-muted uppercase">Fix next</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {details.improvements!.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {details.note && (
        <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          {details.note}
        </p>
      )}
    </div>
  )
}

export function SectionBreakdown({ result }: { result: FullTestResult }) {
  const sections = SECTION_KEYS.filter((key) => result[key].details)
  if (sections.length === 0) return null
  return (
    <section>
      <h2 className="text-lg font-bold text-ink">Section breakdown</h2>
      <div className="mt-3 space-y-3">
        {sections.map((key) => (
          <SectionDetailCard key={key} section={key} details={result[key].details!} />
        ))}
      </div>
    </section>
  )
}
