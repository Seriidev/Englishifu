import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { HiOutlineChevronDown } from 'react-icons/hi2'
import { fieldClass } from '../auth/formStyles'

interface CountrySelectProps {
  id: string
  value: string
  countries: string[]
  onChange: (value: string) => void
}

export default function CountrySelect({
  id,
  value,
  countries,
  onChange,
}: CountrySelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [dropUp, setDropUp] = useState(false)
  const [listMaxHeight, setListMaxHeight] = useState(240)
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return countries
    return countries.filter((name) => name.toLowerCase().includes(needle))
  }, [countries, query])

  useLayoutEffect(() => {
    if (!open || !rootRef.current) return
    const rect = rootRef.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom - 12
    const above = rect.top - 12
    const upward = below < 200 && above > below
    const available = Math.max(96, (upward ? above : below) - 48)
    setDropUp(upward)
    setListMaxHeight(Math.min(240, available))
  }, [open])

  useEffect(() => {
    if (!open) return
    searchRef.current?.focus()
    const onPointer = (event: MouseEvent) => {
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

  const choose = (next: string) => {
    onChange(next)
    setOpen(false)
    setQuery('')
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current)
          setQuery('')
        }}
        className={`${fieldClass} flex items-center justify-between gap-2 text-left dark:border-white/15 dark:bg-slate-900 dark:text-white`}
      >
        <span className={`min-w-0 truncate ${value ? '' : 'text-gray-400 dark:text-slate-400'}`}>
          {value || 'Select country'}
        </span>
        <HiOutlineChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      </button>

      {open ? (
        <div
          className={`absolute z-30 w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg dark:border-white/10 dark:bg-slate-900 ${
            dropUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search country"
            aria-label="Search country"
            className="w-full border-b border-gray-100 bg-white px-4 py-2.5 text-sm text-ink outline-none placeholder:text-gray-400 dark:border-white/10 dark:bg-slate-900 dark:text-white"
          />
          <ul
            role="listbox"
            aria-labelledby={id}
            style={{ maxHeight: listMaxHeight }}
            className="overflow-y-auto py-1"
          >
            {filtered.map((name) => {
              const selected = name === value
              return (
                <li key={name} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => choose(name)}
                    className={`block w-full px-4 py-2 text-left text-sm ${
                      selected
                        ? 'bg-indigo-500 font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5'
                    }`}
                  >
                    {name}
                  </button>
                </li>
              )
            })}
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                No countries found
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
