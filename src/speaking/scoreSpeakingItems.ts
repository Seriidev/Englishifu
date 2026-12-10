import type { ItemRecording, SpeakingSectionConfig, SpeakingTaskType } from './types'
import {
  calculateSpeakingScore,
  itemScoreFromSpeakingRubric,
  scoreSpeakingWithAI,
} from './speakingScoring'
import type { SpeakingRubricScore } from '../types/aiRubric'
import { transcribeRecording, transcriptionErrorMessage } from './nvidiaAsr'
import {
  assessInterview,
  compareRepeat,
  type InterviewBasics,
  type RepeatComparison,
} from './transcriptScoring'
import type { SectionScore } from '../scoring/overallScoring'
import { averageRubric, type RubricArea } from '../scoring/testInsights'

export interface ResultItem {
  id: string
  label: string
  prompt: string
  taskType: SpeakingTaskType
}

export interface ItemResult {
  itemId: string
  score: number
  /** Recognized speech (NVIDIA ASR, or the AI rubric transcript as a fallback). */
  transcript?: string
  repeat?: RepeatComparison
  basics?: InterviewBasics
  ai?: SpeakingRubricScore
  /** Why speech recognition failed (shown to the user). */
  asrError?: string
  /** Item-level problem: no audio, or a provisional score was used. */
  error?: string
}

export function speakingResultItems(config: SpeakingSectionConfig): ResultItem[] {
  return [
    ...config.listenRepeatItems.map((i) => ({
      id: i.id,
      label: 'Listen & Repeat',
      prompt: i.transcript,
      taskType: 'listen-and-repeat' as const,
    })),
    ...config.interviewItems.map((i) => ({
      id: i.id,
      label: 'Interview',
      prompt: i.questionText,
      taskType: 'interview' as const,
    })),
  ]
}

export function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError'
}

function isRateLimited(err: unknown): boolean {
  return /429|503|quota|rate limit|high demand/i.test(err instanceof Error ? err.message : '')
}

/**
 * Listen & Repeat: NVIDIA transcript vs. the target sentence. Interview: AI rubric when
 * available, otherwise a basic estimate from the transcript.
 */
export async function scoreSpeakingItem(
  item: ResultItem,
  rec: ItemRecording | undefined,
  signal?: AbortSignal,
): Promise<ItemResult> {
  if (!rec?.blob) return { itemId: item.id, score: 0, error: 'No audio captured' }

  const result: ItemResult = { itemId: item.id, score: 3 }
  let durationSec = rec.durationMs / 1000
  try {
    const asr = await transcribeRecording(rec.blob)
    result.transcript = asr.transcript
    if (asr.durationSec) durationSec = asr.durationSec
  } catch (err) {
    result.asrError = transcriptionErrorMessage(err)
  }
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

  if (item.taskType === 'listen-and-repeat') {
    if (result.transcript === undefined) {
      // ASR down: the Gemini rubric call also returns a transcript to compare against.
      try {
        const ai = await scoreSpeakingWithAI(rec.blob, item.prompt, item.taskType, signal)
        result.transcript = ai.transcript
      } catch (err) {
        if (isAbort(err)) throw err
        result.error = 'Could not recognize speech — provisional mid score used.'
        return result
      }
    }
    result.repeat = compareRepeat(item.prompt, result.transcript)
    result.score = result.repeat.score
    return result
  }

  if (result.transcript !== undefined) {
    result.basics = assessInterview(result.transcript, durationSec)
  }
  try {
    result.ai = await scoreSpeakingWithAI(rec.blob, item.prompt, item.taskType, signal)
    result.score = itemScoreFromSpeakingRubric(result.ai)
    if (result.transcript === undefined) {
      result.transcript = result.ai.transcript
      result.basics = assessInterview(result.ai.transcript, durationSec)
    }
  } catch (err) {
    if (isAbort(err)) throw err
    if (result.basics) {
      result.score = result.basics.score
    } else {
      result.error = isRateLimited(err)
        ? 'AI is rate-limited right now — provisional mid score used. Wait a minute and try again.'
        : 'Scoring unavailable — provisional mid score used.'
    }
  }
  return result
}

/** Scores a whole section in the background (full test); never rejects. */
export async function scoreSpeakingSession(
  config: SpeakingSectionConfig,
  recordings: readonly ItemRecording[],
): Promise<SectionScore> {
  const items = speakingResultItems(config)
  const results: ItemResult[] = []
  for (const item of items) {
    try {
      results.push(await scoreSpeakingItem(item, recordings.find((r) => r.itemId === item.id)))
    } catch {
      results.push({ itemId: item.id, score: 3, error: 'Scoring failed' })
    }
  }

  const band = calculateSpeakingScore(results.map((r) => r.score))
  const repeats = results.flatMap((r) => (r.repeat ? [r.repeat] : []))
  const withAi = results.flatMap((r) => (r.ai ? [r.ai] : []))
  const basics = results.flatMap((r) => (r.basics ? [r.basics] : []))
  const rubric = [
    averageRubric('speaking.fluency', 'Fluency & coherence', withAi.map((ai) => ai.fluencyCoherence)),
    averageRubric('speaking.language', 'Language use', withAi.map((ai) => ai.languageUse)),
    averageRubric('speaking.topic', 'Topic development', withAi.map((ai) => ai.topicDevelopment)),
    withAi.length === 0
      ? averageRubric('speaking.length', 'Interview answer length', basics.map((b) => b.score))
      : null,
  ].filter((area): area is RubricArea => area !== null)

  const missed = [...new Set(repeats.flatMap((r) => r.missedWords))].slice(0, 10)
  const failed = results.filter((r) => r.error).length
  return {
    rawScore: band.rawScore,
    bandScore: band.bandScore,
    details: {
      areas: repeats.length
        ? [
            {
              id: 'speaking.repeat',
              label: 'Listen & Repeat word accuracy',
              correct: repeats.reduce((sum, r) => sum + r.matchedWords, 0),
              total: repeats.reduce((sum, r) => sum + r.referenceWords, 0),
            },
          ]
        : [],
      rubric,
      feedback: withAi.map((ai) => `Interview: ${ai.feedback}`),
      improvements: [
        ...(missed.length ? [`Words you missed when repeating: ${missed.join(', ')}`] : []),
        ...new Set(basics.flatMap((b) => b.notes)),
      ].slice(0, 6),
      note: failed
        ? `${failed} of ${results.length} answers could not be analyzed; a provisional mid score was used for them.`
        : undefined,
    },
  }
}
