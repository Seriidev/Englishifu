/**
 * Shared AI rubric score shapes used by frontend helpers.
 * Server handlers in /api return the same JSON.
 */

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

export interface SpeakingRubricScore {
  fluencyCoherence: number
  languageUse: number
  topicDevelopment: number
  overallBand: number
  transcript: string
  feedback: string
}

export type WritingAiTaskType =
  | 'build-sentence'
  | 'write-email'
  | 'academic-discussion'
  | 'argumentative-essay'
  | 'motivational-essay'
