import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  geminiGenerateJson,
  geminiSpeakingApiKey,
  geminiWritingApiKey,
  uniqueGeminiKeys,
} from '../_lib/gemini.js'
import { rejectIfLimited } from '../_lib/rateLimit.js'

const SECTIONS = ['reading', 'listening', 'speaking', 'writing'] as const

const LANGUAGES: Record<string, string> = {
  en: 'English',
  ru: 'Russian',
  tm: 'Turkmen',
}

/** Caps model input; a full test summary is a few KB. */
const MAX_INPUT_CHARS = 12_000

function str(value: unknown, max = 300): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function list(value: unknown, maxItems: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, maxItems) : []
}

/** Keeps only the fields the coach needs, so clients can't stuff the prompt. */
function compactSection(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null
  const score = raw as Record<string, unknown>
  const details = (score.details ?? {}) as Record<string, unknown>
  return {
    band: Number(score.bandScore) || 0,
    accuracy: list(details.areas, 20).map((area) => {
      const a = area as Record<string, unknown>
      return { area: str(a.label, 80), correct: Number(a.correct) || 0, total: Number(a.total) || 0 }
    }),
    rubric: list(details.rubric, 8).map((item) => {
      const r = item as Record<string, unknown>
      return { criterion: str(r.label, 80), score: Number(r.score) || 0, max: Number(r.max) || 5 }
    }),
    raterFeedback: list(details.feedback, 6).map((f) => str(f, 500)),
    toFix: list(details.improvements, 8).map((f) => str(f, 200)),
    note: str(details.note, 200) || undefined,
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (await rejectIfLimited(req, res, 'test-feedback', 8, 10 * 60 * 1000)) return

  const apiKeys = uniqueGeminiKeys(geminiWritingApiKey(), geminiSpeakingApiKey())
  if (apiKeys.length === 0) {
    return res.status(503).json({ error: 'GEMINI_WRITING_API_KEY is not configured' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const sections: Record<string, unknown> = {}
  for (const name of SECTIONS) {
    const compact = compactSection(body[name])
    if (compact) sections[name] = compact
  }
  if (Object.keys(sections).length === 0) {
    return res.status(400).json({ error: 'No section scores provided' })
  }

  const input = JSON.stringify({
    overallBand: Number(body.overallBandScore) || 0,
    cefr: str(body.cefr, 4),
    sections,
  })
  if (input.length > MAX_INPUT_CHARS) {
    return res.status(413).json({ error: 'Result summary is too large' })
  }

  const language = LANGUAGES[str(body.language, 4)] ?? 'English'
  const system = `You are an experienced TOEFL iBT coach. You get a student's full practice test result:
band scores (1–6 scale) per section, accuracy by task and question type, rubric averages (0–5),
rater feedback and things to fix.

Write a short, honest diagnosis:
- summary: 2–3 sentences on the overall level and the single biggest problem.
- weaknesses: the 3–5 weakest skills, most important first. "area" names the skill
  (e.g. "Listening — inference questions"), "why" cites the evidence from the data
  (percentages, scores), "action" is one concrete exercise the student can do this week.
- plan: 3–5 short steps for the next 2 weeks.

If the writing notes mention purpose, vague wording, or a quoted weak phrase, make that a writing weakness and give a practice step for it.
Only use evidence present in the data; never invent scores. Ignore areas with very few answers.
Write every text field in ${language}; keep TOEFL task names in English.
Respond ONLY with JSON matching the schema.`

  try {
    const parsed = await geminiGenerateJson({
      apiKey: apiKeys,
      system,
      parts: [{ text: input }],
      maxOutputTokens: 8192,
      schema: {
        type: 'OBJECT',
        properties: {
          summary: { type: 'STRING' },
          weaknesses: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                area: { type: 'STRING' },
                why: { type: 'STRING' },
                action: { type: 'STRING' },
              },
              required: ['area', 'why', 'action'],
            },
          },
          plan: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['summary', 'weaknesses', 'plan'],
      },
    })

    return res.status(200).json({
      summary: str(parsed.summary, 1200),
      weaknesses: list(parsed.weaknesses, 5).map((item) => {
        const w = (item ?? {}) as Record<string, unknown>
        return { area: str(w.area, 120), why: str(w.why, 400), action: str(w.action, 400) }
      }),
      plan: list(parsed.plan, 5).map((step) => str(step, 300)),
    })
  } catch (err) {
    console.error('Test feedback error:', err)
    return res.status(502).json({ error: 'AI feedback is unavailable right now' })
  }
}
