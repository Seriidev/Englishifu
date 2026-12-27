import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  geminiGenerateJson,
  geminiSpeakingApiKey,
  geminiWritingApiKey,
  uniqueGeminiKeys,
} from '../_lib/gemini.js'
import { rejectIfLimited } from '../_lib/rateLimit.js'

export type WritingTaskTypeAi =
  | 'build-sentence'
  | 'write-email'
  | 'academic-discussion'
  | 'argumentative-essay'
  | 'motivational-essay'

interface ScoreWritingRequest {
  taskType: WritingTaskTypeAi
  prompt: string
  studentResponse: string
  language?: string
}

const COACH_LANGUAGES: Record<string, string> = {
  en: 'English',
  ru: 'Russian',
  tm: 'Turkmen',
}

function coachNotes(raw: unknown): WritingCoachNote[] {
  if (!Array.isArray(raw)) return []
  const notes: WritingCoachNote[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const note = item as Record<string, unknown>
    const focus = typeof note.focus === 'string' ? note.focus.trim().slice(0, 40) : ''
    const quote = typeof note.quote === 'string' ? note.quote.trim().slice(0, 160) : ''
    const advice = typeof note.advice === 'string' ? note.advice.trim().slice(0, 400) : ''
    if (!focus || !advice) continue
    notes.push({ focus, quote, advice })
    if (notes.length === 4) break
  }
  return notes
}

export interface WritingCoachNote {
  focus: string
  quote: string
  advice: string
}

export interface WritingRubricScore {
  grammar: number
  vocabulary: number
  organization: number
  taskAchievement: number
  overallBand: number
  feedback: string
  strengths: string[]
  improvements: string[]
  coaching: WritingCoachNote[]
}

function clamp01to5(n: unknown): number {
  const v = typeof n === 'number' ? n : Number(n)
  if (Number.isNaN(v)) return 0
  return Math.max(0, Math.min(5, Math.round(v * 2) / 2))
}

function bandFromRubric(scores: {
  grammar: number
  vocabulary: number
  organization: number
  taskAchievement: number
}): number {
  const sum =
    scores.grammar +
    scores.vocabulary +
    scores.organization +
    scores.taskAchievement
  return Math.round((sum / 20) * 6 * 2) / 2
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    return res.status(204).end()
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (await rejectIfLimited(req, res, 'score-writing', 15, 10 * 60 * 1000)) return

  const apiKeys = uniqueGeminiKeys(
    geminiWritingApiKey(),
    geminiSpeakingApiKey(),
  )
  if (apiKeys.length === 0) {
    return res.status(503).json({ error: 'GEMINI_WRITING_API_KEY is not configured' })
  }

  const body = req.body as ScoreWritingRequest
  const { taskType, prompt, studentResponse } = body ?? {}
  const language =
    COACH_LANGUAGES[typeof body?.language === 'string' ? body.language : ''] ?? 'English'
  const isEssay =
    taskType === 'argumentative-essay' || taskType === 'motivational-essay'

  if (!studentResponse?.trim()) {
    return res.status(400).json({ error: 'No response provided' })
  }

  const coachFocus = isEssay
    ? `Then coach the actual essay, not a generic template:
- feedback: 2 sentences on the weakest part of this essay and what to fix first.
- strengths: up to 3 things this essay already does.
- improvements: 3 short practice actions for this week.
- coaching: 3 or 4 notes, most important first. Each note has:
  - focus: a short label such as Thesis, Support, Weak phrasing, Structure, Lesson, or Grammar.
  - quote: a short phrase copied from the student's own text. Use an empty string only if there is nothing to quote.
  - advice: what is weak and one stronger way to say it, or what to practice.
Always include a Structure note: name the paragraph or section that is thin, missing, or off-task.
Always include a Weak phrasing note when a sentence is vague, empty, or too simple, and quote that sentence.
${
  taskType === 'argumentative-essay'
    ? 'Always include a Thesis or Support note: whether the position is clear and whether the arguments use real examples.'
    : 'Always include a Lesson note: whether the story shows a clear change and a specific lesson.'
}`
    : `Then coach the actual text, not a generic essay:
- feedback: 2 sentences on the single skill to work on first.
- strengths: up to 3 things this response already does.
- improvements: 3 short practice actions for this week.
- coaching: 3 or 4 notes, most important first. Each note has:
  - focus: a short label such as Purpose, Weak phrasing, Support, Tone, or Grammar.
  - quote: a short phrase copied from the student's own text. Use an empty string only if there is nothing to quote.
  - advice: what is weak and one stronger way to say it, or what to practice.
Always include a Purpose note: for an email, whether the reason and the request are clear; for a discussion, whether the opinion and why they hold it are clear.
Always include a Weak phrasing note when a sentence is vague, empty, or too simple, and quote that sentence.`

  const systemPrompt = `You are an expert ${isEssay ? 'essay' : 'TOEFL iBT'} Writing rater and coach.
Score the student's response on 4 dimensions, each 0-5:
- Grammar & Mechanics: correctness of grammar, syntax, punctuation
- Vocabulary & Word Choice: range and precision of vocabulary
- Organization & Coherence: logical structure, clear transitions, paragraph organization
- Task Achievement: how well the response fulfills the specific task requirements

Be a strict but fair rater. Do not inflate scores. Average independent-level writing is 3.0, not 4.5.
Task type: ${taskType ?? 'unknown'}
Task prompt: ${prompt ?? ''}

${coachFocus}
Write feedback, strengths, improvements, focus, and advice in ${language}. Keep quotes in the student's original words.

Respond ONLY with valid JSON matching this exact schema, no other text.`

  try {
    const parsed = await geminiGenerateJson({
      apiKey: apiKeys,
      system: systemPrompt,
      parts: [{ text: studentResponse }],
      schema: {
        type: 'OBJECT',
        properties: {
          grammar: { type: 'NUMBER' },
          vocabulary: { type: 'NUMBER' },
          organization: { type: 'NUMBER' },
          taskAchievement: { type: 'NUMBER' },
          feedback: { type: 'STRING' },
          strengths: { type: 'ARRAY', items: { type: 'STRING' } },
          improvements: { type: 'ARRAY', items: { type: 'STRING' } },
          coaching: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                focus: { type: 'STRING' },
                quote: { type: 'STRING' },
                advice: { type: 'STRING' },
              },
              required: ['focus', 'quote', 'advice'],
            },
          },
        },
        required: [
          'grammar',
          'vocabulary',
          'organization',
          'taskAchievement',
          'feedback',
          'strengths',
          'improvements',
          'coaching',
        ],
      },
    })

    const rubric = {
      grammar: clamp01to5(parsed.grammar),
      vocabulary: clamp01to5(parsed.vocabulary),
      organization: clamp01to5(parsed.organization),
      taskAchievement: clamp01to5(parsed.taskAchievement),
    }

    const result: WritingRubricScore = {
      ...rubric,
      overallBand: bandFromRubric(rubric),
      feedback:
        typeof parsed.feedback === 'string'
          ? parsed.feedback
          : 'Review grammar, vocabulary, and how fully you addressed the prompt.',
      strengths: Array.isArray(parsed.strengths)
        ? parsed.strengths.map(String).slice(0, 3)
        : [],
      improvements: Array.isArray(parsed.improvements)
        ? parsed.improvements.map(String).slice(0, 3)
        : [],
      coaching: coachNotes(parsed.coaching),
    }

    return res.status(200).json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to score response'
    console.error('Writing scoring error:', err)
    if (/API key not valid/i.test(message)) {
      return res.status(401).json({
        error:
          'GEMINI_WRITING_API_KEY is not valid. Copy the full key from Google AI Studio (it usually starts with AIza).',
      })
    }
    return res.status(500).json({ error: message || 'Failed to score response' })
  }
}
