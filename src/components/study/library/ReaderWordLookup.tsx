import { useCallback, useEffect, useState } from 'react'
import { Languages, Pin } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { useLanguage } from '../../../i18n/LanguageContext'
import { mockToeflVocabulary } from '../../../mocks/studyContentMock'
import type { VocabWord } from '../../../types/studyContent'
import {
  explainWord,
  translateWord,
  type TranslateLang,
  type WordExplanation,
  type WordTranslation,
} from '../../../utils/explainWord'
import {
  customVocabId,
  readSavedVocabIds,
  saveCustomVocabWord,
  writeSavedVocabIds,
} from '../../../utils/vocabStorage'

interface MenuState {
  x: number
  y: number
  word: string
  context: string
}

interface ReaderWordLookupProps {
  enabled?: boolean
}

type PanelKind = 'explain' | 'translate'

function selectedText(selection: Selection | null) {
  return selection?.toString().replace(/\s+/g, ' ').trim() ?? ''
}

function wordFromPoint(doc: Document, x: number, y: number) {
  const range =
    doc.caretRangeFromPoint?.(x, y) ??
    (() => {
      const pos = doc.caretPositionFromPoint?.(x, y)
      if (!pos) return null
      const next = doc.createRange()
      next.setStart(pos.offsetNode, pos.offset)
      next.collapse(true)
      return next
    })()
  if (!range) return ''
  const node = range.startContainer
  if (node.nodeType !== Node.TEXT_NODE) return ''
  const text = node.textContent ?? ''
  let start = range.startOffset
  let end = range.startOffset
  while (start > 0 && /[A-Za-z'-]/.test(text[start - 1] ?? '')) start -= 1
  while (end < text.length && /[A-Za-z'-]/.test(text[end] ?? '')) end += 1
  return text.slice(start, end)
}

function sentenceAround(selection: Selection | null, word: string) {
  const node = selection?.anchorNode
  const text = node?.textContent ?? ''
  if (!text) return ''
  const index = text.toLowerCase().indexOf(word.toLowerCase())
  if (index < 0) return text.replace(/\s+/g, ' ').trim().slice(0, 180)
  const from = Math.max(0, index - 70)
  const to = Math.min(text.length, index + word.length + 70)
  return text.slice(from, to).replace(/\s+/g, ' ').trim().slice(0, 180)
}

function normalizeLookup(raw: string) {
  const cleaned = raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0 || parts.length > 4) return ''
  const phrase = parts
    .map((part) => part.replace(/^[^A-Za-z]+|[^A-Za-z'-]+$/g, ''))
    .filter(Boolean)
    .join(' ')
  return /^[A-Za-z][A-Za-z' -]*$/.test(phrase) ? phrase : ''
}

function pointFromEvent(event: MouseEvent, iframe?: HTMLIFrameElement | null) {
  if (!iframe) return { x: event.clientX, y: event.clientY }
  const rect = iframe.getBoundingClientRect()
  return { x: rect.left + event.clientX, y: rect.top + event.clientY }
}

function defaultTranslateLang(lang: string): TranslateLang {
  return lang === 'tm' ? 'tm' : 'ru'
}

export default function ReaderWordLookup({ enabled = true }: ReaderWordLookupProps) {
  const { user } = useAuth()
  const { lang } = useLanguage()
  const userId = user?.id ?? null
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [activeWord, setActiveWord] = useState('')
  const [panel, setPanel] = useState<WordExplanation | null>(null)
  const [translation, setTranslation] = useState<WordTranslation | null>(null)
  const [panelKind, setPanelKind] = useState<PanelKind>('explain')
  const [targetLang, setTargetLang] = useState<TranslateLang>(() =>
    defaultTranslateLang(lang),
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const closeAll = useCallback(() => {
    setMenu(null)
    setPanel(null)
    setTranslation(null)
    setError(null)
    setLoading(false)
  }, [])

  const openMenu = useCallback(
    (event: MouseEvent, doc: Document, iframe?: HTMLIFrameElement | null) => {
      if (!enabled) return
      const selection = doc.getSelection()
      const picked =
        normalizeLookup(selectedText(selection)) ||
        normalizeLookup(wordFromPoint(doc, event.clientX, event.clientY))
      if (!picked) return
      event.preventDefault()
      const point = pointFromEvent(event, iframe)
      setPanel(null)
      setTranslation(null)
      setError(null)
      setSaved(false)
      setActiveWord(picked)
      setTargetLang(defaultTranslateLang(lang))
      setMenu({
        x: Math.min(Math.max(8, point.x), window.innerWidth - 180),
        y: Math.min(Math.max(8, point.y), window.innerHeight - 140),
        word: picked,
        context: sentenceAround(selection, picked),
      })
    },
    [enabled, lang],
  )

  useEffect(() => {
    setTargetLang(defaultTranslateLang(lang))
  }, [lang])

  useEffect(() => {
    if (!enabled) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAll()
    }
    const onPointer = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-reader-lookup]')) return
      setMenu(null)
    }

    const bindDoc = (doc: Document, iframe?: HTMLIFrameElement | null) => {
      const insideSurface = (event: Event) => {
        if (iframe) return true
        const target = event.target
        const node =
          target instanceof Element
            ? target
            : target instanceof Node
              ? target.parentElement
              : null
        return Boolean(node?.closest('[data-reader-surface]'))
      }
      const onContext = (event: MouseEvent) => {
        if (!insideSurface(event)) return
        openMenu(event, doc, iframe)
      }
      const onSelectEnd = (event: Event) => {
        if (event instanceof MouseEvent && event.button === 2) return
        if (!insideSurface(event)) return
        window.setTimeout(() => {
          const selection = doc.getSelection()
          const picked = normalizeLookup(selectedText(selection))
          if (!picked || !selection?.rangeCount) return
          const rect = selection.getRangeAt(0).getBoundingClientRect()
          const point = pointFromEvent(
            { clientX: rect.left, clientY: rect.bottom + 6 } as MouseEvent,
            iframe,
          )
          setPanel(null)
          setTranslation(null)
          setError(null)
          setSaved(false)
          setActiveWord(picked)
          setTargetLang(defaultTranslateLang(lang))
          setMenu({
            x: Math.min(Math.max(8, point.x), window.innerWidth - 180),
            y: Math.min(Math.max(8, point.y), window.innerHeight - 140),
            word: picked,
            context: sentenceAround(selection, picked),
          })
        }, 20)
      }
      doc.addEventListener('contextmenu', onContext)
      doc.addEventListener('mouseup', onSelectEnd)
      doc.addEventListener('touchend', onSelectEnd)
      return () => {
        doc.removeEventListener('contextmenu', onContext)
        doc.removeEventListener('mouseup', onSelectEnd)
        doc.removeEventListener('touchend', onSelectEnd)
      }
    }

    const cleanups: Array<() => void> = [bindDoc(document)]
    const iframes = [...document.querySelectorAll('iframe[data-reader-frame]')]
    for (const frame of iframes) {
      const iframe = frame as HTMLIFrameElement
      const bindFrame = () => {
        try {
          const doc = iframe.contentDocument
          if (doc) cleanups.push(bindDoc(doc, iframe))
        } catch {
          /* PDF plugin frames may block access */
        }
      }
      iframe.addEventListener('load', bindFrame)
      bindFrame()
      cleanups.push(() => iframe.removeEventListener('load', bindFrame))
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onPointer)
    return () => {
      cleanups.forEach((fn) => fn())
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onPointer)
    }
  }, [closeAll, enabled, lang, openMenu])

  const markSaved = (word: string) => {
    const ids = readSavedVocabIds(userId)
    const mock = mockToeflVocabulary.find(
      (item) => item.word.toLowerCase() === word.toLowerCase(),
    )
    setSaved(ids.includes(mock?.id ?? customVocabId(word)))
  }

  const explain = async () => {
    const word = menu?.word || panel?.word || translation?.word || activeWord
    const context = menu?.context || panel?.example || ''
    if (!word) return
    setActiveWord(word)
    setLoading(true)
    setError(null)
    setPanelKind('explain')
    setMenu(null)
    try {
      const result = await explainWord(word, context)
      setPanel(result)
      markSaved(result.word)
    } catch (err) {
      setPanel({
        word,
        phonetic: '',
        partOfSpeech: '',
        definition: '',
        example: context,
      })
      setError(err instanceof Error ? err.message : 'Could not explain this word')
    } finally {
      setLoading(false)
    }
  }

  const translate = async (nextLang = targetLang, source = menu) => {
    const word = source?.word || panel?.word || translation?.word || activeWord
    const context = source?.context || panel?.example || ''
    if (!word) return
    setActiveWord(word)
    setLoading(true)
    setError(null)
    setPanelKind('translate')
    setTargetLang(nextLang)
    setMenu(null)
    try {
      const result = await translateWord(word, context, nextLang)
      setTranslation(result)
      markSaved(result.word)
    } catch (err) {
      setTranslation({ word, translation: '', lang: nextLang })
      setError(err instanceof Error ? err.message : 'Could not translate this word')
    } finally {
      setLoading(false)
    }
  }

  const addToMyWords = async (source?: WordExplanation | null) => {
    const current = source ?? panel
    const word = current?.word || translation?.word || menu?.word
    if (!word) return
    setSaving(true)
    setError(null)
    try {
      let explained = current?.definition ? current : null
      if (!explained) {
        try {
          explained = await explainWord(word, menu?.context || current?.example)
        } catch {
          explained = {
            word,
            phonetic: current?.phonetic || '',
            partOfSpeech: current?.partOfSpeech || 'word',
            definition: current?.definition || translation?.translation || '',
            example: current?.example || menu?.context || '',
          }
        }
      }
      const mock = mockToeflVocabulary.find(
        (item) => item.word.toLowerCase() === explained.word.toLowerCase(),
      )
      if (mock) {
        const ids = readSavedVocabIds(userId)
        if (!ids.includes(mock.id)) writeSavedVocabIds(userId, [...ids, mock.id])
      } else {
        const custom: VocabWord = {
          id: customVocabId(explained.word),
          word: explained.word,
          phonetic: explained.phonetic,
          partOfSpeech: explained.partOfSpeech,
          definition: explained.definition,
          example: explained.example || menu?.context || '',
          topic: 'reading',
          translation: translation?.translation || undefined,
        }
        saveCustomVocabWord(userId, custom)
      }
      setSaved(true)
      setMenu(null)
      if (!panel) setPanel(explained)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this word')
    } finally {
      setSaving(false)
    }
  }

  const panelWord = panel?.word || translation?.word || menu?.word || activeWord || 'Word'

  return (
    <>
      {menu ? (
        <div
          data-reader-lookup
          className="fixed z-[80] min-w-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-slate-800"
          style={{ left: menu.x, top: menu.y }}
        >
          <button
            type="button"
            onClick={() => void explain()}
            className="block w-full px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-white dark:hover:bg-white/10"
          >
            Explain
          </button>
          <button
            type="button"
            onClick={() => void translate()}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-white dark:hover:bg-white/10"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden />
            Translate
          </button>
          <button
            type="button"
            onClick={() => void addToMyWords()}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-white dark:hover:bg-white/10"
          >
            <Pin className="h-3.5 w-3.5" aria-hidden />
            Add to My words
          </button>
        </div>
      ) : null}

      {loading || panel || translation || error ? (
        <div
          data-reader-lookup
          className="fixed inset-x-3 bottom-4 z-[80] mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-slate-800 sm:inset-x-auto sm:right-6 sm:bottom-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {panelWord}
              </p>
              {panelKind === 'explain' && (panel?.phonetic || panel?.partOfSpeech) ? (
                <p className="text-sm text-slate-500">
                  {[panel.phonetic, panel.partOfSpeech].filter(Boolean).join(' · ')}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={closeAll}
              className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Close
            </button>
          </div>

          {panelKind === 'translate' ? (
            <div className="mt-3 flex gap-2">
              {(['ru', 'tm'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  disabled={loading}
                  onClick={() => void translate(code, menu)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    targetLang === code
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {code === 'ru' ? 'RU' : 'TM'}
                </button>
              ))}
            </div>
          ) : null}

          {loading ? (
            <p className="mt-3 text-sm text-slate-500">
              {panelKind === 'translate' ? 'Translating this word…' : 'Looking up this word…'}
            </p>
          ) : panelKind === 'translate' && translation?.translation ? (
            <p className="mt-3 text-base font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
              {translation.translation}
            </p>
          ) : panelKind === 'explain' && panel?.definition ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {panel.definition}
            </p>
          ) : null}
          {error && !loading ? (
            <p className="mt-3 text-sm text-rose-600">{error}</p>
          ) : null}
          {panelKind === 'explain' && panel?.example && !loading ? (
            <p className="mt-2 text-sm text-slate-500">{panel.example}</p>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            {panelKind === 'explain' ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => void translate()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
              >
                <Languages className="h-4 w-4" aria-hidden />
                Translate
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => void explain()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
              >
                Explain
              </button>
            )}
            <button
              type="button"
              disabled={saving || loading || saved}
              onClick={() => void addToMyWords(panel)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
            >
              <Pin className="h-4 w-4" aria-hidden />
              {saved ? 'In My words' : saving ? 'Saving…' : 'Add to My words'}
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
