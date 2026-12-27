import { Link } from 'react-router-dom'
import { HiOutlineArrowLeft } from 'react-icons/hi2'

interface ReaderHeaderProps {
  backTo: string
  title: string
  author?: string
}

export default function ReaderHeader({ backTo, title, author }: ReaderHeaderProps) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
      >
        <HiOutlineArrowLeft className="h-4 w-4" aria-hidden />
        Library
      </Link>
      <div className="min-w-0 text-center">
        <h2 className="truncate text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
          {title}
        </h2>
        {author ? (
          <p className="truncate text-sm text-slate-500">{author}</p>
        ) : null}
      </div>
      <div className="invisible" aria-hidden>
        <span className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold">
          <HiOutlineArrowLeft className="h-4 w-4" />
          Library
        </span>
      </div>
    </div>
  )
}
