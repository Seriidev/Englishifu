import { Link } from 'react-router-dom'
import type { PracticeExerciseItem } from '../../../types/studyPlace'
import { STUDY_RETURN_STATE } from '../../../utils/sectionReturn'

interface PracticeExercisesListProps {
  items: PracticeExerciseItem[]
}

const CARD_ACCENT: Record<string, { card: string; button: string }> = {
  reading: {
    card: 'from-sky-400/35 via-sky-500/10 ring-sky-400/50',
    button: 'bg-sky-500 hover:bg-sky-400',
  },
  speaking: {
    card: 'from-amber-400/40 via-amber-500/10 ring-amber-400/50',
    button: 'bg-amber-500 hover:bg-amber-400',
  },
  writing: {
    card: 'from-emerald-400/35 via-emerald-500/10 ring-emerald-400/50',
    button: 'bg-emerald-500 hover:bg-emerald-400',
  },
  listening: {
    card: 'from-violet-400/40 via-violet-500/10 ring-violet-400/50',
    button: 'bg-violet-500 hover:bg-violet-400',
  },
}

export default function PracticeExercisesList({
  items,
}: PracticeExercisesListProps) {
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => {
        const accent = CARD_ACCENT[item.id] ?? {
          card: 'from-indigo-400/30 via-indigo-500/10 ring-indigo-400/40',
          button: 'bg-indigo-500 hover:bg-indigo-400',
        }
        return (
          <article
            key={item.id}
            className={`flex h-full flex-col rounded-2xl bg-white bg-gradient-to-br p-4 shadow-md ring-1 ${accent.card}`}
          >
            <h3 className="text-base font-bold leading-snug text-slate-900">
              {item.title}
            </h3>
            <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
              {item.description}
            </p>
            <Link
              to={item.path}
              state={STUDY_RETURN_STATE}
              className={`mt-4 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold text-white transition ${accent.button}`}
            >
              Start
            </Link>
          </article>
        )
      })}
    </section>
  )
}
