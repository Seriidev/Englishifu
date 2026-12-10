import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HiOutlineChevronDown } from 'react-icons/hi2'

export interface AppSelectOption {
  value: string
  label: string
}

interface AppSelectProps {
  id?: string
  value: string
  options: AppSelectOption[]
  onChange: (value: string) => void
  className?: string
  ariaLabel?: string
  placeholder?: string
}

export function pageIsDark(): boolean {
  return Boolean(document.querySelector('.study-place.dark'))
}

export function menuPanelClass(dark: boolean): string {
  return dark
    ? 'border border-white/10 bg-[#1e293b] text-slate-100 shadow-lg'
    : 'border border-slate-200 bg-white text-slate-700 shadow-lg'
}

export function menuOptionClass(selected: boolean, dark: boolean): string {
  if (selected) {
    return dark
      ? 'bg-indigo-500/25 font-semibold text-indigo-100'
      : 'bg-indigo-50 font-semibold text-indigo-700'
  }
  return dark
    ? 'text-slate-200 hover:bg-white/10'
    : 'text-slate-700 hover:bg-slate-50'
}

export default function AppSelect({
  id,
  value,
  options,
  onChange,
  className = '',
  ariaLabel,
  placeholder = 'Select',
}: AppSelectProps) {
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const menuId = useId()
  const [menuBox, setMenuBox] = useState({ top: 0, left: 0, width: 0 })
  const current = options.find((item) => item.value === value)?.label
  const stretch = /\b(w-full|flex-1)\b/.test(className)

  const place = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.max(rect.width, 160)
    let left = rect.left
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - 8 - width)
    }
    const menuHeight = menuRef.current?.offsetHeight ?? 0
    const below = rect.bottom + 6
    const top =
      menuHeight > 0 &&
      below + menuHeight > window.innerHeight - 8 &&
      rect.top > menuHeight + 8
        ? rect.top - 6 - menuHeight
        : below
    setMenuBox({ top, left, width })
  }

  useLayoutEffect(() => {
    if (!open) return
    setDark(pageIsDark())
    place()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      className={`relative min-w-0 ${stretch ? 'w-full' : 'inline-block'} ${
        className.includes('flex-1') ? 'flex-1' : ''
      }`}
    >
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={ariaLabel}
        onClick={() => setOpen((currentOpen) => !currentOpen)}
        className={`inline-flex items-center justify-between gap-2 text-left ${
          stretch ? 'w-full' : ''
        } ${className}`}
      >
        <span className={`min-w-0 truncate ${current ? '' : 'text-slate-400'}`}>
          {current || placeholder}
        </span>
        <HiOutlineChevronDown className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
      </button>
      {open
        ? createPortal(
            <ul
              ref={menuRef}
              id={menuId}
              role="listbox"
              style={{ top: menuBox.top, left: menuBox.left, width: menuBox.width }}
              className={`fixed z-[80] max-h-60 overflow-y-auto rounded-xl py-1 ${menuPanelClass(dark)}`}
            >
              {options.map((item) => {
                const selected = item.value === value
                return (
                  <li key={item.value || item.label} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      className={`block w-full px-3 py-2 text-left text-sm transition ${menuOptionClass(selected, dark)}`}
                      onClick={() => {
                        onChange(item.value)
                        setOpen(false)
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                )
              })}
            </ul>,
            document.body,
          )
        : null}
    </div>
  )
}
