export interface WordExplanation {
  word: string
  phonetic: string
  partOfSpeech: string
  definition: string
  example: string
}

export type TranslateLang = 'ru' | 'tm'

export interface WordTranslation {
  word: string
  translation: string
  lang: TranslateLang
}

export async function explainWord(
  word: string,
  context?: string,
): Promise<WordExplanation> {
  const res = await fetch('/api/explain-word', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word, context }),
  })
  const data = (await res.json().catch(() => ({}))) as WordExplanation & {
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || 'Could not explain this word')
  }
  return data
}

export async function translateWord(
  word: string,
  context: string | undefined,
  lang: TranslateLang,
): Promise<WordTranslation> {
  const res = await fetch('/api/explain-word', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word, context, mode: 'translate', lang }),
  })
  const data = (await res.json().catch(() => ({}))) as WordTranslation & {
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || 'Could not translate this word')
  }
  return data
}
