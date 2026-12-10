import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { HiOutlineChevronDown } from 'react-icons/hi2'
import { menuOptionClass, menuPanelClass, pageIsDark } from '../../shared/AppSelect'

interface Option<T extends string> {
  id: T
  label: string
}

interface LibraryFilterMenuProps<T extends string> {
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  defaultValue?: T
  fullWidth?: boolean
}

export function FilterScrollRow({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`flex w-full min-w-0 max-w-full flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain pb-1 [&>*]:shrink-0 ${className}`}
    >
      {children}
    </div>
  )
}

export default function LibraryFilterMenu<T extends string>({
  label,
  value,
  options,
  onChange,
  defaultValue = 'all' as T,
  fullWidth = false,
}: LibraryFilterMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const menuId = useId()
  const [menuBox, setMenuBox] = useState({ top: 0, left: 0, width: 0 })
  const current = options.find((item) => item.id === value)?.label ?? label
  const isDefault = value === defaultValue

  const place = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = fullWidth ? rect.width : Math.max(rect.width, 160)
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
  }, [open, fullWidth])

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
    <div ref={rootRef} className={`relative shrink-0 ${fullWidth ? 'w-full' : ''}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={`${fullWidth ? 'flex w-full justify-between' : 'inline-flex'} items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
          isDefault
            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15'
            : 'bg-indigo-500 text-white hover:bg-indigo-600'
        }`}
      >
        {current}
        <HiOutlineChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
      </button>
      {open
        ? createPortal(
            <ul
              ref={menuRef}
              id={menuId}
              role="listbox"
              style={{ top: menuBox.top, left: menuBox.left, width: menuBox.width }}
              className={`fixed z-[70] max-h-60 overflow-y-auto rounded-xl py-1 ${menuPanelClass(dark)}`}
            >
              {options.map((item) => {
                const selected = item.id === value
                return (
                  <li key={item.id || item.label} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      className={`block w-full px-3 py-2 text-left text-sm transition ${menuOptionClass(selected, dark)}`}
                      onClick={() => {
                        onChange(item.id)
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
