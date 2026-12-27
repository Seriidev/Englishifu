import { useEffect, useMemo, useState } from 'react'
import { Pin } from 'lucide-react'
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from 'react-icons/hi2'
import { useAuth } from '../auth/AuthContext'
import SectionTitleHint from '../components/study/SectionTitleHint'
import VocabWordCard from '../components/study/vocabulary/VocabWordCard'
import { FilterScrollRow } from '../components/study/library/LibraryFilterMenu'
import { mockToeflVocabulary } from '../mocks/studyContentMock'
import type { VocabTopic, VocabWord } from '../types/studyContent'
import {
  readCustomVocabWords,
  readSavedVocabIds,
  writeSavedVocabIds,
} from '../utils/vocabStorage'

const PAGE_SIZE = 10

const TOPICS: { id: 'all' | VocabTopic; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'academic', label: 'Academic' },
  { id: 'campus', label: 'Campus' },
  { id: 'science', label: 'Science' },
  { id: 'conversation', label: 'Conversation' },
  { id: 'environment', label: 'Environment' },
  { id: 'toefl', label: 'TOEFL Preparation' },
  { id: 'reading', label: 'Reading' },
]

export default function StudyVocabularyPage() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [topic, setTopic] = useState<'all' | VocabTopic>('all')
  const [myWordsOnly, setMyWordsOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readSavedVocabIds(userId),
  )
  const [customWords, setCustomWords] = useState<VocabWord[]>(() =>
    readCustomVocabWords(userId),
  )

  useEffect(() => {
    setSavedIds(readSavedVocabIds(userId))
    setCustomWords(readCustomVocabWords(userId))
  }, [userId])

  const savedSet = useMemo(() => new Set(savedIds), [savedIds])
  const catalog = useMemo(
    () => [...mockToeflVocabulary, ...customWords],
    [customWords],
  )

  const filtered = useMemo(() => {
    return catalog.filter((item) => {
      const saved = savedSet.has(item.id)
      if (myWordsOnly ? !saved : saved) return false
      if (topic !== 'all' && item.topic !== topic) return false
      return true
    })
  }, [catalog, myWordsOnly, savedSet, topic])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  useEffect(() => {
    setPage(1)
  }, [topic, myWordsOnly])

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
      writeSavedVocabIds(userId, next)
      setCustomWords(readCustomVocabWords(userId))
      return next
    })
  }

  const speak = (word: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    const utter = new SpeechSynthesisUtterance(word)
    utter.lang = 'en-US'
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
  }

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <SectionTitleHint
          title="Vocabulary"
          hint="Learn useful words by topic, hear the pronunciation, and save them to My words."
        />
        <button
          type="button"
          onClick={() => setMyWordsOnly((value) => !value)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            myWordsOnly
              ? 'bg-indigo-500 text-white hover:bg-indigo-600'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
          aria-pressed={myWordsOnly}
          aria-label={`My words, ${savedIds.length} learned`}
        >
          <Pin className="h-4 w-4" aria-hidden />
          <span className="tabular-nums">{savedIds.length}</span>
          My words
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterScrollRow>
          {TOPICS.map((item) => {
            const active = topic === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTopic(item.id)}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? 'bg-indigo-500 text-white hover:bg-indigo-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </FilterScrollRow>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            aria-label="Previous page"
          >
            <HiOutlineChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-800">
            {safePage}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages || filtered.length === 0}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            aria-label="Next page"
          >
            <HiOutlineChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {pageItems.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
          {myWordsOnly
            ? 'No saved words yet. Tap the pin on a card to add it here.'
            : catalog.some(
                  (item) => topic === 'all' || item.topic === topic,
                )
              ? 'Pinned words are in My words.'
              : 'No words in this topic.'}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {pageItems.map((item) => (
            <li key={item.id}>
              <VocabWordCard
                item={item}
                saved={savedSet.has(item.id)}
                onToggleSave={toggleSave}
                onSpeak={speak}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
