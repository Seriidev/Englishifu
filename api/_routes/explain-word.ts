import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  applyCors,
  getAuthenticatedUser,
} from '../_lib/auth.js'
import {
  geminiGenerateJson,
  geminiSpeakingApiKey,
  geminiWritingApiKey,
  uniqueGeminiKeys,
} from '../_lib/gemini.js'
import { rejectIfLimited } from '../_lib/rateLimit.js'

interface ExplainWordRequest {
  word?: string
  context?: string
  mode?: string
  lang?: string
}

interface WordExplanation {
  word: string
  phonetic: string
  partOfSpeech: string
  definition: string
  example: string
}

interface WordTranslation {
  word: string
  translation: string
  lang: 'ru' | 'tm'
}

type TranslateLang = 'ru' | 'tm'

function targetLang(value: unknown): TranslateLang {
  return value === 'tm' || value === 'tk' ? 'tm' : 'ru'
}

function languageName(lang: TranslateLang) {
  return lang === 'tm' ? 'Turkmen' : 'Russian'
}

function cleanWord(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/^[^A-Za-z]+|[^A-Za-z'-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48)
}

function shortText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

async function explainWithDictionary(word: string): Promise<WordExplanation | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
      { signal: controller.signal },
    )
    if (!res.ok) return null
    const data = (await res.json()) as Array<{
      word?: string
      phonetic?: string
      phonetics?: Array<{ text?: string }>
      meanings?: Array<{
        partOfSpeech?: string
        definitions?: Array<{ definition?: string; example?: string }>
      }>
    }>
    const entry = Array.isArray(data) ? data[0] : null
    const meaning = entry?.meanings?.[0]
    const definition = shortText(meaning?.definitions?.[0]?.definition, 240)
    if (!definition) return null
    const phonetic =
      shortText(entry?.phonetic, 60) ||
      shortText(entry?.phonetics?.find((item) => item.text)?.text, 60)
    return {
      word: shortText(entry?.word, 48) || word,
      phonetic,
      partOfSpeech: shortText(meaning?.partOfSpeech, 24) || 'word',
      definition,
      example: shortText(meaning?.definitions?.[0]?.example, 180),
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function translateWithGemini(
  word: string,
  context: string,
  lang: TranslateLang,
): Promise<WordTranslation | null> {
  const apiKeys = uniqueGeminiKeys(geminiWritingApiKey(), geminiSpeakingApiKey())
  if (apiKeys.length === 0) return null
  try {
    const parsed = await geminiGenerateJson({
      apiKey: apiKeys,
      system:
        'You translate English words for language learners. Reply with a short, natural translation.',
      parts: [
        {
          text: `Translate the English word or short phrase "${word}" into ${languageName(lang)}.${
            context ? ` It appears in this sentence: ${context}` : ''
          } Give the meaning that fits this sentence. Keep it to one short translation, with a second common meaning only if needed.`,
        },
      ],
      schema: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          translation: { type: 'STRING' },
        },
        required: ['translation'],
      },
      maxOutputTokens: 128,
    })
    const translation = shortText(parsed.translation, 160)
    if (!translation || translation.toLowerCase() === word.toLowerCase()) return null
    return {
      word: shortText(parsed.word, 48) || word,
      translation,
      lang,
    }
  } catch {
    return null
  }
}

async function translateWithMyMemory(
  word: string,
  lang: TranslateLang,
): Promise<WordTranslation | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const pair = lang === 'tm' ? 'en|tk' : 'en|ru'
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${pair}`,
      { signal: controller.signal },
    )
    if (!res.ok) return null
    const data = (await res.json()) as {
      responseData?: { translatedText?: string }
      matches?: Array<{ translation?: string }>
    }
    const candidates = [
      data.responseData?.translatedText,
      ...(Array.isArray(data.matches) ? data.matches.map((item) => item.translation) : []),
    ]
    const translation = candidates
      .map((item) => shortText(item, 160))
      .find((item) => item && item.toLowerCase() !== word.toLowerCase())
    if (!translation) return null
    return { word, translation, lang }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function explainWithGemini(
  word: string,
  context: string,
): Promise<WordExplanation | null> {
  const apiKeys = uniqueGeminiKeys(geminiWritingApiKey(), geminiSpeakingApiKey())
  if (apiKeys.length === 0) return null
  try {
    const parsed = await geminiGenerateJson({
      apiKey: apiKeys,
      system:
        'You explain English words for language learners. Reply with a short, simple definition.',
      parts: [
        {
          text: `Explain the English word or short phrase "${word}".${
            context ? ` It appears in this sentence: ${context}` : ''
          } Keep the definition to one or two short sentences.`,
        },
      ],
      schema: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          phonetic: { type: 'STRING' },
          partOfSpeech: { type: 'STRING' },
          definition: { type: 'STRING' },
          example: { type: 'STRING' },
        },
        required: ['definition'],
      },
      maxOutputTokens: 256,
    })
    const definition = shortText(parsed.definition, 240)
    if (!definition) return null
    return {
      word: shortText(parsed.word, 48) || word,
      phonetic: shortText(parsed.phonetic, 60),
      partOfSpeech: shortText(parsed.partOfSpeech, 24) || 'word',
      definition,
      example: shortText(parsed.example, 180) || context,
    }
  } catch {
    return null
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const body = (req.body ?? {}) as ExplainWordRequest
  const translating = body.mode === 'translate'
  const user = await getAuthenticatedUser(req)
  if (!user) {
    return res.status(401).json({
      error: translating ? 'Sign in to translate a word' : 'Sign in to explain a word',
    })
  }

  if (await rejectIfLimited(req, res, 'explain-word', 60, 10 * 60 * 1000)) return

  const word = cleanWord(body.word)
  const context = shortText(body.context, 220)
  if (!word || !/^[A-Za-z][A-Za-z' -]*$/.test(word)) {
    return res.status(400).json({ error: 'Select one English word or a short phrase' })
  }

  if (translating) {
    const lang = targetLang(body.lang)
    const translated =
      (await translateWithMyMemory(word, lang)) ??
      (await translateWithGemini(word, context, lang))
    if (!translated) {
      return res.status(404).json({ error: 'No translation found for this word' })
    }
    return res.status(200).json(translated)
  }

  const explained =
    (await explainWithDictionary(word)) ?? (await explainWithGemini(word, context))
  if (!explained) {
    return res.status(404).json({ error: 'No explanation found for this word' })
  }

  if (!explained.example && context) explained.example = context
  return res.status(200).json(explained)
}
