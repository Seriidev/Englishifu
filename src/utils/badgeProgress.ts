import type { CefrLevel } from '../types/cefr'
import { readSavedVocabIds } from './vocabStorage'

const STORAGE_KEY = 'englishcore_badge_progress_v1'

export type BadgeExerciseKind =
  | 'reading'
  | 'listening'
  | 'speaking'
  | 'writing'
  | 'placement'
  | 'essay'

interface ExerciseEvent {
  at: string
  kind: BadgeExerciseKind
}

interface StoredProgress {
  exercises: ExerciseEvent[]
  speakingExercises: number
  grammarPerfect: number
  speakingClubJoined: boolean
}

export interface BadgeStatsInput {
  userId: string | null
  cefrLevel?: CefrLevel
  placementCompletedAt?: string
  xp: number
  speakingClubJoined?: boolean
}

export interface BadgeView {
  id: string
  title: string
  description: string
  current: number
  goal: number
  unlocked: boolean
}

function emptyProgress(): StoredProgress {
  return {
    exercises: [],
    speakingExercises: 0,
    grammarPerfect: 0,
    speakingClubJoined: false,
  }
}

function storageKey(userId: string) {
  return `${STORAGE_KEY}:${userId}`
}

function readStored(userId: string | null): StoredProgress {
  if (!userId) return emptyProgress()
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return emptyProgress()
    const parsed = JSON.parse(raw) as Partial<StoredProgress>
    return {
      exercises: Array.isArray(parsed.exercises)
        ? parsed.exercises.filter(
            (item): item is ExerciseEvent =>
              Boolean(item) &&
              typeof item.at === 'string' &&
              typeof item.kind === 'string',
          )
        : [],
      speakingExercises: Math.max(0, Number(parsed.speakingExercises) || 0),
      grammarPerfect: Math.max(0, Number(parsed.grammarPerfect) || 0),
      speakingClubJoined: Boolean(parsed.speakingClubJoined),
    }
  } catch {
    return emptyProgress()
  }
}

function writeStored(userId: string, next: StoredProgress) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next))
  } catch {
    /* ignore quota / private mode */
  }
}

function todayKey(iso = new Date().toISOString()) {
  return iso.slice(0, 10)
}

export function recordExercise(
  userId: string | null | undefined,
  kind: BadgeExerciseKind,
) {
  if (!userId) return
  const current = readStored(userId)
  current.exercises = [
    ...current.exercises,
    { at: new Date().toISOString(), kind },
  ].slice(-400)
  writeStored(userId, current)
}

export function recordSpeakingExercise(userId: string | null | undefined) {
  if (!userId) return
  const current = readStored(userId)
  current.speakingExercises += 1
  current.exercises = [
    ...current.exercises,
    { at: new Date().toISOString(), kind: 'speaking' as const },
  ].slice(-400)
  writeStored(userId, current)
}

export function recordGrammarResult(
  userId: string | null | undefined,
  correct: number,
  total: number,
) {
  if (!userId || total <= 0) return
  recordExercise(userId, 'placement')
  if (correct < total) return
  const current = readStored(userId)
  current.grammarPerfect += 1
  writeStored(userId, current)
}

export function markSpeakingClubJoined(userId: string | null | undefined) {
  if (!userId) return
  const current = readStored(userId)
  if (current.speakingClubJoined) return
  current.speakingClubJoined = true
  writeStored(userId, current)
}

export async function fetchSpeakingClubJoined(): Promise<boolean> {
  const res = await fetch('/api/students/badge-stats', {
    credentials: 'include',
  })
  if (!res.ok) return false
  const data = (await res.json()) as { speakingClubJoined?: boolean }
  return Boolean(data.speakingClubJoined)
}

function clamp(value: number, goal: number) {
  return Math.max(0, Math.min(goal, value))
}

export function buildBadgeViews(input: BadgeStatsInput): BadgeView[] {
  const stored = readStored(input.userId)
  const words = readSavedVocabIds(input.userId).length
  const today = todayKey()
  const exercisesToday = stored.exercises.filter(
    (item) => todayKey(item.at) === today,
  ).length
  const firstSteps = Boolean(input.cefrLevel || input.placementCompletedAt)
  const speakingClub =
    Boolean(input.speakingClubJoined) || stored.speakingClubJoined
  const englishPro = input.cefrLevel === 'C1' || input.cefrLevel === 'C2'

  const badges: BadgeView[] = [
    {
      id: 'first-steps',
      title: 'First Steps',
      description: 'Complete your first Level Test',
      current: firstSteps ? 1 : 0,
      goal: 1,
      unlocked: firstSteps,
    },
    {
      id: 'knowledge-seeker',
      title: 'Knowledge Seeker',
      description: 'Learn 100 new words',
      current: clamp(words, 100),
      goal: 100,
      unlocked: words >= 100,
    },
    {
      id: 'speaking-star',
      title: 'Speaking Star',
      description: 'Join a Speaking Club',
      current: speakingClub ? 1 : 0,
      goal: 1,
      unlocked: speakingClub,
    },
    {
      id: 'quick-learner',
      title: 'Quick Learner',
      description: 'Complete 5 exercises in one day',
      current: clamp(exercisesToday, 5),
      goal: 5,
      unlocked: exercisesToday >= 5,
    },
    {
      id: 'top-student',
      title: 'Top Student',
      description: 'Reach 1000 points',
      current: clamp(input.xp, 1000),
      goal: 1000,
      unlocked: input.xp >= 1000,
    },
    {
      id: 'fluent-speaker',
      title: 'Fluent Speaker',
      description: 'Complete 50 speaking exercises',
      current: clamp(stored.speakingExercises, 50),
      goal: 50,
      unlocked: stored.speakingExercises >= 50,
    },
    {
      id: 'grammar-master',
      title: 'Grammar Master',
      description: 'Get 100% in 5 grammar tests',
      current: clamp(stored.grammarPerfect, 5),
      goal: 5,
      unlocked: stored.grammarPerfect >= 5,
    },
    {
      id: 'english-pro',
      title: 'English Pro',
      description: 'Reach C1 level',
      current: englishPro ? 1 : 0,
      goal: 1,
      unlocked: englishPro,
    },
  ]

  return badges
}
