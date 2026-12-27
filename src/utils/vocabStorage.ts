import type { VocabWord } from '../types/studyContent'

const KEY_PREFIX = 'englishcore_saved_vocab_v1'

interface SavedVocabEntry {
  id: string
  savedAt: string | null
  word?: VocabWord
}

function keyFor(userId: string | null) {
  return `${KEY_PREFIX}:${userId ?? 'guest'}`
}

function parseCustomWord(value: unknown): VocabWord | undefined {
  if (!value || typeof value !== 'object') return undefined
  const item = value as Partial<VocabWord>
  if (typeof item.id !== 'string' || typeof item.word !== 'string') return undefined
  return {
    id: item.id,
    word: item.word,
    phonetic: typeof item.phonetic === 'string' ? item.phonetic : '',
    partOfSpeech: typeof item.partOfSpeech === 'string' ? item.partOfSpeech : 'word',
    definition: typeof item.definition === 'string' ? item.definition : '',
    example: typeof item.example === 'string' ? item.example : '',
    topic: 'reading',
    ...(typeof item.translation === 'string' && item.translation
      ? { translation: item.translation }
      : {}),
  }
}

function readEntries(userId: string | null): SavedVocabEntry[] {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      if (typeof item === 'string') return [{ id: item, savedAt: null }]
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as { id?: unknown }).id === 'string'
      ) {
        const savedAt = (item as { savedAt?: unknown }).savedAt
        const word = parseCustomWord((item as { word?: unknown }).word)
        return [
          {
            id: (item as { id: string }).id,
            savedAt: typeof savedAt === 'string' ? savedAt : null,
            ...(word ? { word } : {}),
          },
        ]
      }
      return []
    })
  } catch {
    return []
  }
}

function writeEntries(userId: string | null, entries: SavedVocabEntry[]) {
  localStorage.setItem(keyFor(userId), JSON.stringify(entries))
}

export function customVocabId(word: string) {
  return `book:${word.trim().toLowerCase()}`
}

export function readSavedVocabIds(userId: string | null): string[] {
  return readEntries(userId).map((entry) => entry.id)
}

export function readCustomVocabWords(userId: string | null): VocabWord[] {
  return readEntries(userId).flatMap((entry) => (entry.word ? [entry.word] : []))
}

export function writeSavedVocabIds(userId: string | null, ids: string[]) {
  try {
    const previous = new Map(readEntries(userId).map((entry) => [entry.id, entry]))
    const now = new Date().toISOString()
    const next = ids.map((id) => {
      const prev = previous.get(id)
      return {
        id,
        savedAt: prev?.savedAt ?? now,
        ...(prev?.word ? { word: prev.word } : {}),
      }
    })
    writeEntries(userId, next)
  } catch {
    /* ignore */
  }
}

export function saveCustomVocabWord(userId: string | null, word: VocabWord) {
  try {
    const entries = readEntries(userId)
    const existing = entries.find((entry) => entry.id === word.id)
    if (existing) {
      if (!existing.word) return
      writeEntries(
        userId,
        entries.map((entry) =>
          entry.id === word.id
            ? {
                ...entry,
                word: {
                  ...existing.word!,
                  ...word,
                  translation: word.translation || existing.word?.translation,
                },
              }
            : entry,
        ),
      )
      return
    }
    writeEntries(userId, [
      ...entries,
      { id: word.id, savedAt: new Date().toISOString(), word },
    ])
  } catch {
    /* ignore */
  }
}

export function vocabLearnedStats(userId: string | null, weekStartMs: number) {
  const entries = readEntries(userId)
  const thisWeek = entries.filter((entry) => {
    if (!entry.savedAt) return false
    const at = new Date(entry.savedAt).getTime()
    return Number.isFinite(at) && at >= weekStartMs
  }).length
  return { total: entries.length, thisWeek }
}
