import { Link } from 'react-router-dom'
import type { TestAnalysis } from '../../../scoring/testAnalysis'
import { STUDY_RETURN_STATE } from '../../../utils/sectionReturn'

interface TestWeaknessCardProps {
  analysis: TestAnalysis
}

export default function TestWeaknessCard({ analysis }: TestWeaknessCardProps) {
  return (
    <section>
      <h2 className="text-base font-bold text-slate-900">
        Where you are weak
      </h2>

      <div className="mt-3">
        {!analysis.hasResult ? (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
            Finish the full test above. We will mark weak sections and the
            exact question types to practice.
          </p>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-3">
            {analysis.weakSpots.map((spot) => (
              <article
                key={spot.id}
                className="flex min-w-0 flex-col rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    {spot.section}
                  </h3>
                  <p className="text-xs font-semibold text-slate-400">
                    Band {spot.band.toFixed(1)}
                  </p>
                </div>
                <p className="mt-1 text-xs font-semibold text-rose-500">{spot.behind}</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-500">
                  {spot.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <p className="mt-3 mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-950 dark:bg-amber-400/15 dark:text-amber-100">
                  <span className="font-semibold">Your work: </span>
                  {spot.work}
                </p>
                <Link
                  to={spot.practicePath}
                  state={STUDY_RETURN_STATE}
                  className="mt-auto inline-flex items-center justify-center rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-400"
                >
                  Practice only this gap
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
