import { Link } from 'react-router-dom'
import { STUDY_RETURN_STATE } from '../../../utils/sectionReturn'

export default function FullTestSimulationCard() {
  return (
    <section className="relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-[22px] bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-5 py-5 text-white shadow-[0_16px_40px_-12px_rgba(139,92,246,0.9)] ring-1 ring-white/25 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6">
      <div
        className="pointer-events-none absolute -top-12 right-24 h-36 w-36 rounded-full bg-white/25 blur-2xl"
        aria-hidden
      />
      <div className="relative min-w-0">
        <p className="text-[11px] font-bold tracking-[0.16em] text-white/90 uppercase">
          Full exam
        </p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
          TOEFL Preparation FULL TEST
        </h2>
        <p className="mt-1 text-sm text-white/90">
          Reading, listening, speaking, and writing in one sitting.
        </p>
      </div>
      <Link
        to="/full-test"
        state={STUDY_RETURN_STATE}
        className="keep-white relative inline-flex w-full shrink-0 items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-bold text-violet-700 shadow-md transition hover:bg-violet-50 sm:w-auto"
      >
        Start test
      </Link>
    </section>
  )
}
