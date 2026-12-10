/**
 * Per-skill breakdown for the full test: what each section measured, and where the
 * student is weak. Everything here is plain JSON so it can be saved with the result.
 */

export type InsightSection = 'reading' | 'listening' | 'speaking' | 'writing'

/** Share of correct answers in one area (task type or question type). */
export interface AccuracyArea {
  id: string
  label: string
  correct: number
  total: number
}

/** Average rubric score in one criterion (e.g. writing grammar, 0–5). */
export interface RubricArea {
  id: string
  label: string
  score: number
  max: number
}

export interface SectionDetails {
  areas?: AccuracyArea[]
  rubric?: RubricArea[]
  /** AI feedback per task, e.g. "Email: …". */
  feedback?: string[]
  /** Concrete things to fix (AI improvements, missed words…). */
  improvements?: string[]
  /** Caveat shown under the section, e.g. scores that fell back to estimates. */
  note?: string
}

export interface QuestionOutcome {
  prompt?: string
  correct: boolean
}

export interface StepRecord {
  /** Task type id, e.g. `academic_passage`. */
  task: string
  correct: number
  total: number
  /** Per-question results when the task has separate questions. */
  outcomes?: QuestionOutcome[]
}

export interface AiTestReport {
  summary: string
  weaknesses: { area: string; why: string; action: string }[]
  plan: string[]
}

const TASK_LABELS: Record<string, string> = {
  complete_the_words: 'Complete the Words',
  read_in_daily_life: 'Read in Daily Life',
  academic_passage: 'Academic passages',
  listen_and_choose: 'Choose a response',
  listen_to_a_conversation: 'Conversations',
  listen_to_an_announcement: 'Announcements',
  listen_to_an_academic_talk: 'Academic talks',
}

const QUESTION_TYPES: { id: string; label: string; pattern: RegExp }[] = [
  {
    id: 'vocabulary',
    label: 'Vocabulary in context',
    pattern: /closest in meaning|the (word|phrase|term)\s+["“'‘]|refers to|is used to mean/i,
  },
  {
    id: 'main_idea',
    label: 'Main idea',
    pattern: /main (idea|topic|point|purpose)|mainly (about|discuss)|primarily (about|discuss)|best title|summar/i,
  },
  {
    id: 'inference',
    label: 'Inference',
    pattern: /infer|impl(y|ied)|most likely|probably|suggest|conclu(de|sion)|what will .* (do|happen)|\bmean\b/i,
  },
  {
    id: 'purpose',
    label: 'Reasons & purpose',
    pattern: /\bwhy\b|purpose|in order to|intend|attitude|opinion|feel about|think about/i,
  },
]

const DETAIL = { id: 'detail', label: 'Details & facts' }

export function questionTypeOf(prompt: string): { id: string; label: string } {
  return QUESTION_TYPES.find((type) => type.pattern.test(prompt)) ?? DETAIL
}

/** Accuracy by task type, plus by question type for tasks with written questions. */
export function buildAccuracyAreas(section: InsightSection, records: readonly StepRecord[]): AccuracyArea[] {
  const areas = new Map<string, AccuracyArea>()
  const add = (id: string, label: string, correct: number, total: number) => {
    if (total <= 0) return
    const area = areas.get(id) ?? { id, label, correct: 0, total: 0 }
    area.correct += correct
    area.total += total
    areas.set(id, area)
  }

  for (const record of records) {
    add(`${section}.task.${record.task}`, TASK_LABELS[record.task] ?? record.task, record.correct, record.total)
    if (record.task === 'listen_and_choose') continue
    for (const outcome of record.outcomes ?? []) {
      if (!outcome.prompt) continue
      const type = questionTypeOf(outcome.prompt)
      add(`${section}.q.${type.id}`, `${type.label} questions`, outcome.correct ? 1 : 0, 1)
    }
  }
  return [...areas.values()]
}

export function averageRubric(
  id: string,
  label: string,
  values: readonly number[],
  max = 5,
): RubricArea | null {
  if (values.length === 0) return null
  const score = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10
  return { id, label, score, max }
}

const TIPS: Record<string, string> = {
  'task.complete_the_words':
    'Work on spelling and word forms: learn word families (decide, decision, decisive) and common academic words.',
  'task.read_in_daily_life':
    'Scan emails, notices and chats for who / what / when / where before reading the options.',
  'task.academic_passage':
    'After each paragraph, say its main point in one sentence; it makes academic questions faster.',
  'task.listen_and_choose':
    'Focus on the speaker’s intent (request, complaint, offer), not on repeated keywords.',
  'task.listen_to_a_conversation':
    'Track the problem and the solution in campus conversations; jot down 3–4 keywords.',
  'task.listen_to_an_announcement':
    'Listen for the purpose first, then dates, times, places and changes.',
  'task.listen_to_an_academic_talk':
    'Note the topic, each new point and examples; signal words like “however” and “for example” matter.',
  'q.main_idea': 'Summarize the whole text or talk in one sentence before answering main-idea questions.',
  'q.detail':
    'Find the exact sentence or moment that answers the question; correct options are usually paraphrased.',
  'q.inference': 'Ask “what must be true?”; reject options that go beyond what was said.',
  'q.purpose':
    'For “why” questions, find the stated reason or cause, and ask why the speaker or writer mentions it.',
  'q.vocabulary': 'Use context: replace the word with each option and reread the sentence.',
  'writing.build_sentence':
    'Practice English word order: subject + verb + object, question forms, and where adverbs go.',
  'writing.grammar': 'Review tenses, articles and subject–verb agreement; proofread for 2 minutes at the end.',
  'writing.vocabulary': 'Replace basic words (good, bad, thing) with precise ones and use topic vocabulary.',
  'writing.organization':
    'Use a clear structure: opening, 2 supported points, closing, with linking words between ideas.',
  'writing.task': 'Answer every part of the prompt and give a specific reason or example for each point.',
  'speaking.repeat':
    'Shadow short sentences: listen once, then repeat word-for-word, keeping articles and endings.',
  'speaking.fluency': 'Speak in phrases, not single words; pause briefly instead of “um”.',
  'speaking.language': 'Use a few complete, correct sentences with varied vocabulary.',
  'speaking.topic': 'Answer the question directly, then add one reason and one example.',
  'speaking.length': 'Use the full 45 seconds: answer, reason, example, short conclusion.',
}

export interface Insight {
  section: InsightSection
  id: string
  label: string
  /** 0–1 */
  ratio: number
  /** Human-readable value, e.g. "40%" or "2.5/5". */
  value: string
  tip?: string
}

function tipFor(id: string): string | undefined {
  const key = id.split('.').slice(1).join('.')
  return TIPS[key] ?? TIPS[id]
}

function sectionOf(id: string): InsightSection {
  return id.split('.')[0] as InsightSection
}

/** Minimum answers before an accuracy area counts as weak or strong. */
const MIN_ANSWERS = 2

function collectInsights(
  sections: Partial<Record<InsightSection, { details?: SectionDetails }>>,
): Insight[] {
  const all: Insight[] = []
  for (const score of Object.values(sections)) {
    const details = score?.details
    if (!details) continue
    for (const area of details.areas ?? []) {
      if (area.total < MIN_ANSWERS) continue
      const ratio = area.correct / area.total
      all.push({
        section: sectionOf(area.id),
        id: area.id,
        label: area.label,
        ratio,
        value: `${Math.round(ratio * 100)}% (${area.correct}/${area.total})`,
        tip: tipFor(area.id),
      })
    }
    for (const item of details.rubric ?? []) {
      all.push({
        section: sectionOf(item.id),
        id: item.id,
        label: item.label,
        ratio: item.score / item.max,
        value: `${item.score}/${item.max}`,
        tip: tipFor(item.id),
      })
    }
  }
  return all
}

export function analyzeSections(
  sections: Partial<Record<InsightSection, { details?: SectionDetails }>>,
): { weak: Insight[]; strong: Insight[] } {
  const all = collectInsights(sections)
  return {
    weak: all.filter((insight) => insight.ratio < 0.6).sort((a, b) => a.ratio - b.ratio),
    strong: all.filter((insight) => insight.ratio >= 0.8).sort((a, b) => b.ratio - a.ratio),
  }
}

/** Lowest-scoring measured skills in one section, worst first. */
export function weakestInsights(
  section: InsightSection,
  details: SectionDetails | undefined,
  limit = 3,
): Insight[] {
  return collectInsights({ [section]: { details } })
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, limit)
}
