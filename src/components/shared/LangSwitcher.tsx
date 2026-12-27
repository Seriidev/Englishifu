import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Languages } from 'lucide-react'
import { HiOutlineChevronDown } from 'react-icons/hi2'
import { LANG_OPTIONS, type LangCode } from '../../i18n/dictionaries'
import { useLanguage } from '../../i18n/LanguageContext'
import {
  COUNTRIES,
  countryByCode,
  detectCountryCode,
  saveCountryCode,
} from '../../i18n/countries'
import { menuOptionClass, menuPanelClass } from './AppSelect'

export default function LangSwitcher({
  className = '',
  variant = 'icon',
  onSelect,
}: {
  className?: string
  variant?: 'icon' | 'menu'
  onSelect?: () => void
}) {
  const { lang, setLang, t } = useLanguage()
  const menuId = useId()
  const countryMenuId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [countryOpen, setCountryOpen] = useState(false)
  const [country, setCountry] = useState(detectCountryCode)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const inline = variant === 'menu'

  const selectedCountry = countryByCode(country)

  useEffect(() => {
    if (!open || !buttonRef.current) return

    const place = () => {
      const rect = buttonRef.current!.getBoundingClientRect()
      const width = 220
      const left = Math.min(
        Math.max(12, rect.right - width),
        window.innerWidth - width - 12,
      )
      setPos({ top: rect.bottom + 8, left })
    }

    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  useEffect(() => {
    if (inline) return

    if (!open) {
      setCountryOpen(false)
      return
    }

    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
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
  }, [open, inline])

  const chooseLang = (code: LangCode) => {
    setLang(code)
    setOpen(false)
    onSelect?.()
  }

  const chooseCountry = (code: string) => {
    const next = countryByCode(code)
    setCountry(next.code)
    saveCountryCode(next.code)
    setLang(next.lang)
    setCountryOpen(false)
    setOpen(false)
    onSelect?.()
  }

  const options = (
    <>
      {LANG_OPTIONS.map(({ code, label }) => {
        const active = lang === code
        return (
          <button
            key={code}
            type="button"
            onClick={() => chooseLang(code)}
            className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition ${menuOptionClass(active, false)}`}
          >
            {label}
            {active && <Check className="h-4 w-4" aria-hidden />}
          </button>
        )
      })}

      <div className="my-1 border-t border-slate-100" />

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={countryOpen}
        aria-controls={countryMenuId}
        aria-label={t('lang.countryTitle')}
        onClick={() => setCountryOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
      >
        <span className="min-w-0 truncate">{selectedCountry.name[lang]}</span>
        <HiOutlineChevronDown
          className={`h-4 w-4 shrink-0 opacity-70 transition ${countryOpen ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {countryOpen && (
        <ul
          id={countryMenuId}
          role="listbox"
          aria-label={t('lang.countryTitle')}
          className="max-h-48 overflow-y-auto border-t border-slate-100 py-1"
        >
          {COUNTRIES.map((item) => {
            const selected = item.code === country
            return (
              <li key={item.code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => chooseCountry(item.code)}
                  className={`block w-full px-3 py-2 text-left text-sm transition ${menuOptionClass(selected, false)}`}
                >
                  {item.name[lang]}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )

  if (inline) {
    return (
      <div className={className} role="group" aria-label={t('lang.title')}>
        <p className="px-3 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          {t('lang.title')}
        </p>
        {options}
      </div>
    )
  }

  return (
    <div className={`relative inline-flex ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('lang.open')}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-gray-50"
      >
        <Languages className="h-5 w-5" aria-hidden />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="dialog"
            aria-label={t('lang.open')}
            className={`fixed z-[80] w-[220px] overflow-hidden rounded-xl py-1 ${menuPanelClass(false)}`}
            style={{ top: pos.top, left: pos.left }}
          >
            {options}
          </div>,
          document.body,
        )}
    </div>
  )
}
