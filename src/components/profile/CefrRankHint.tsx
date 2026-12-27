import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { MdVerified } from 'react-icons/md'
import type { CefrLevel } from '../../types/cefr'
import CefrLevelBadge from './CefrLevelBadge'

const SIZE = {
  sm: 20,
  md: 24,
  lg: 26,
} as const

interface CefrRankHintProps {
  level?: CefrLevel | null
  size?: 'sm' | 'md' | 'lg'
  canTakePlacement?: boolean
  onTakePlacement?: () => void
  className?: string
}

export default function CefrRankHint({
  level,
  size = 'md',
  canTakePlacement = false,
  onTakePlacement,
  className = '',
}: CefrRankHintProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (level) {
    return <CefrLevelBadge level={level} size={size} className={className} />
  }

  const explanation = canTakePlacement
    ? 'No rank yet — take Placement'
    : 'No rank yet'

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setOpen((current) => !current)
  }

  return (
    <span ref={rootRef} className={`relative inline-flex shrink-0 ${className}`}>
      <button
        type="button"
        onClick={toggle}
        className="inline-flex items-center text-[#94a3b8] transition hover:text-[#64748b] dark:hover:text-[#cbd5e1]"
        aria-expanded={open}
        aria-label={open ? 'Hide rank explanation' : 'Show rank explanation'}
        title={explanation}
      >
        <MdVerified size={SIZE[size]} aria-hidden />
      </button>
      {open ? (
        <span
          role="tooltip"
          className="absolute top-full left-0 z-50 mt-2 w-max max-w-[16rem] rounded-2xl border border-slate-100 bg-white px-3 py-2 text-left text-sm leading-relaxed text-slate-600 shadow-lg dark:border-white/10"
        >
          {canTakePlacement && onTakePlacement ? (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setOpen(false)
                onTakePlacement()
              }}
              className="font-semibold text-brand hover:underline"
            >
              {explanation}
            </button>
          ) : (
            explanation
          )}
        </span>
      ) : null}
    </span>
  )
}
