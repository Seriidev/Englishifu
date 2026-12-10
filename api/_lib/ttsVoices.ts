/**
 * Cloud TTS voices for Listening — edit here to change how speakers sound.
 *
 * Keys are the casting roles from `src/components/listening/voices.ts`. Each role lists
 * alternates: when two speakers in one script share a role (two male coworkers), the
 * second gets the next voice. No voice id may appear under two roles, so the narrator
 * and every speaker always sound different.
 */

export type TtsRole =
  | 'narrator'
  | 'male_adult'
  | 'female_adult'
  | 'male_young'
  | 'female_young'

export type TtsProvider = 'azure' | 'openai' | 'gemini'

export const CLOUD_VOICES: Record<TtsProvider, Record<TtsRole, readonly string[]>> = {
  /** https://learn.microsoft.com/azure/ai-services/speech-service/language-support?tabs=tts */
  azure: {
    narrator: ['en-US-ChristopherNeural'],
    male_adult: ['en-US-GuyNeural', 'en-US-DavisNeural'],
    female_adult: ['en-US-JennyNeural', 'en-US-MichelleNeural'],
    male_young: ['en-US-AndrewNeural', 'en-US-BrandonNeural'],
    female_young: ['en-US-AvaNeural', 'en-US-AshleyNeural'],
  },
  /** https://platform.openai.com/docs/guides/text-to-speech#voice-options */
  openai: {
    narrator: ['alloy'],
    male_adult: ['onyx', 'ash'],
    female_adult: ['coral', 'shimmer'],
    male_young: ['echo', 'verse'],
    female_young: ['nova', 'sage'],
  },
  /** https://ai.google.dev/gemini-api/docs/speech-generation#voices */
  gemini: {
    narrator: ['Charon'],
    male_adult: ['Iapetus', 'Orus'],
    female_adult: ['Kore', 'Erinome'],
    male_young: ['Puck', 'Achird'],
    female_young: ['Leda', 'Aoede'],
  },
}

/** Speaking-rate tweaks per role; keep ≤ 1 so diction stays exam-clear. */
export const ROLE_RATE: Record<TtsRole, number> = {
  narrator: 0.94,
  male_adult: 0.95,
  female_adult: 0.95,
  male_young: 0.97,
  female_young: 0.97,
}

export const SPEECH_STYLE =
  'Speak clearly in standard American English at a calm, natural pace, like a TOEFL listening recording.'

export function isTtsRole(value: string): value is TtsRole {
  return Object.prototype.hasOwnProperty.call(ROLE_RATE, value)
}

export function voiceFor(provider: TtsProvider, role: TtsRole, variant: number): string {
  const list = CLOUD_VOICES[provider][role]
  return list[Math.abs(variant) % list.length]!
}
