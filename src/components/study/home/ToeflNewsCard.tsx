import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, ImageIcon, X } from 'lucide-react'
import type { ToeflNewsItem } from '../../../types/studyPlace'

interface ToeflNewsCardProps {
  news: ToeflNewsItem | ToeflNewsItem[]
}

const SWIPE_PX = 48

export default function ToeflNewsCard({ news }: ToeflNewsCardProps) {
  const items = Array.isArray(news) ? news : [news]
  const latest = items[0]
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const titleId = useId()
  const drag = useRef<{ x: number; y: number } | null>(null)
  const current = items[index] ?? latest

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight') {
        setIndex((prev) => Math.min(items.length - 1, prev + 1))
      }
      if (e.key === 'ArrowLeft') {
        setIndex((prev) => Math.max(0, prev - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    const prevOverflow = document.body.style.overflow
    const prevPadding = document.body.style.paddingRight
    document.body.style.overflow = 'hidden'
    if (scrollbar > 0) {
      document.body.style.paddingRight = `${scrollbar}px`
    }
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      document.body.style.paddingRight = prevPadding
    }
  }, [items.length, open])

  useEffect(() => {
    if (index > items.length - 1) setIndex(0)
  }, [index, items.length])

  if (!latest || !current) return null

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(items.length - 1, next)))
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, y: event.clientY }
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    drag.current = null
    if (!start || items.length < 2) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return
    go(dx < 0 ? index + 1 : index - 1)
  }

  return (
    <section>
      <h2 className="text-base font-bold text-slate-900">
        News about TOEFL Preparation
      </h2>
      <div className="news-glow-border mt-3 shadow-sm">
        <article className="news-glow-inner bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-900">{latest.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {latest.excerpt}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setIndex(0)
                setOpen(true)
              }}
              className="inline-block text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              See more
            </button>
            {items.length > 1 ? (
              <span className="text-xs font-medium text-slate-400">
                {items.length} news
              </span>
            ) : null}
          </div>
        </article>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close news"
            onClick={() => setOpen(false)}
          />
          <div
            className="relative z-10 flex max-h-[min(90vh,40rem)] w-full max-w-lg touch-pan-y flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null
            }}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute top-3 right-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-sm transition hover:bg-white hover:text-slate-800"
              aria-label="Close"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>

            <div className="shrink-0">
              {current.imageUrl ? (
                <img
                  src={current.imageUrl}
                  alt={current.imageAlt ?? current.title}
                  className="h-48 w-full object-cover sm:h-56"
                  draggable={false}
                />
              ) : (
                <div
                  className="flex h-48 w-full flex-col items-center justify-center gap-2 bg-slate-100 sm:h-56"
                  aria-hidden
                >
                  <ImageIcon className="h-10 w-10 text-slate-300" />
                  <p className="text-xs font-medium text-slate-400">
                    News image
                  </p>
                </div>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              <h3
                id={titleId}
                className="pr-8 text-lg font-bold text-slate-900"
              >
                {current.title}
              </h3>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-500">
                {current.body.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </div>
            </div>

            {items.length > 1 ? (
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
                <button
                  type="button"
                  onClick={() => go(index - 1)}
                  disabled={index === 0}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 disabled:opacity-30"
                  aria-label="Previous news"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>
                <div className="flex items-center gap-1.5" aria-hidden>
                  {items.map((item, itemIndex) => (
                    <span
                      key={item.id}
                      className={`h-1.5 rounded-full transition ${
                        itemIndex === index
                          ? 'w-4 bg-indigo-500'
                          : 'w-1.5 bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <p className="sr-only">
                  News {index + 1} of {items.length}
                </p>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  disabled={index === items.length - 1}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 disabled:opacity-30"
                  aria-label="Next news"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}
