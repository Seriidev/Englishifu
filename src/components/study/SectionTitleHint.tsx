import { useEffect, useRef, useState } from 'react'

interface SectionTitleHintProps {
  title: string
  hint: string
}

export default function SectionTitleHint({ title, hint }: SectionTitleHintProps) {
  const [hintOpen, setHintOpen] = useState(false)
  const hintRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hintOpen) return
    const onPointer = (event: MouseEvent) => {
      if (!hintRef.current?.contains(event.target as Node)) setHintOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHintOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [hintOpen])

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" ref={hintRef}>
      <h2 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
        {title}
      </h2>
      <button
        type="button"
        onClick={() => setHintOpen((open) => !open)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
        aria-expanded={hintOpen}
        aria-label={hintOpen ? 'Hide explanation' : 'Show explanation'}
      >
        !
      </button>
      {hintOpen ? (
        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
