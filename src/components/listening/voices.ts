/**
 * Voice casting for Listening TTS — edit this file to change how speakers sound.
 *
 * Flow: speaker id/label → `SPEAKER_VOICES` → role → voice. With cloud TTS configured,
 * the role → voice id table is `api/_lib/ttsVoices.ts` (Azure / OpenAI / Gemini). The
 * `VOICES` profiles below drive the browser speechSynthesis fallback.
 *
 * `preferred` entries are matched against `SpeechSynthesisVoice.name` (case-insensitive,
 * from the start of a word), best first. Each browser exposes different voices, so every
 * role lists candidates for several platforms:
 *   Edge (Windows/macOS): "Microsoft Jenny Online (Natural)", "Microsoft Guy Online (Natural)", …
 *   Chrome:               "Google US English", "Google UK English Male/Female"
 *   Safari / iOS:         "Samantha", "Daniel", "Karen", "Ava (Enhanced)", …
 * Unlisted high-quality voices (Natural / Enhanced / Google) still beat listed robotic ones.
 */

export type VoiceRole =
  | 'narrator'
  | 'male_adult'
  | 'female_adult'
  | 'male_young'
  | 'female_young'

export type VoiceGender = 'male' | 'female'

export interface VoiceProfile {
  /** `any` lets voice quality win over gender (used for the narrator). */
  gender: VoiceGender | 'any'
  preferred: readonly string[]
  /** Keep ≤ 0.95 so diction stays exam-clear. */
  rate: number
  pitch: number
}

export const VOICES: Record<VoiceRole, VoiceProfile> = {
  narrator: {
    gender: 'any',
    preferred: ['Emma', 'Brian', 'Sonia', 'Ryan', 'Google UK English Female', 'Daniel', 'Karen'],
    rate: 0.88,
    pitch: 1,
  },
  male_adult: {
    gender: 'male',
    preferred: ['Guy', 'Davis', 'Christopher', 'Eric', 'Google UK English Male', 'Tom', 'Alex', 'Aaron', 'David', 'Mark'],
    rate: 0.9,
    pitch: 0.96,
  },
  female_adult: {
    gender: 'female',
    preferred: ['Jenny', 'Aria', 'Michelle', 'Google US English', 'Samantha', 'Allison', 'Zira'],
    rate: 0.9,
    pitch: 1,
  },
  male_young: {
    gender: 'male',
    preferred: ['Andrew', 'Brandon', 'Jason', 'Roger', 'Google UK English Male', 'Alex', 'Aaron', 'Mark', 'David'],
    rate: 0.93,
    pitch: 1.04,
  },
  female_young: {
    gender: 'female',
    preferred: ['Ava', 'Ashley', 'Cora', 'Emma', 'Google US English', 'Samantha', 'Zira'],
    rate: 0.93,
    pitch: 1.06,
  },
}

/** Speaker ids / script labels that carry no explicit `voice` (academic talks, labelled mock text). */
export const SPEAKER_VOICES: Record<string, VoiceRole> = {
  narrator: 'narrator',
  professor: 'male_adult',
  lecturer: 'male_adult',
  student: 'female_young',
  announcer: 'female_adult',
  woman: 'female_adult',
  man: 'male_adult',
  girl: 'female_young',
  boy: 'male_young',
}

export const PAUSES = {
  /** Silence when the speaker changes. */
  speakerChangeMs: 450,
  /** Silence between consecutive lines of the same speaker. */
  sameSpeakerMs: 220,
  /** Silence after a narrator instruction, before the audio itself. */
  afterNarratorMs: 800,
}

/** Narrator instructions spoken before the audio (never names who speaks which line). */
export const NARRATOR_INTROS = {
  enabled: true,
  conversation: 'Listen to a conversation.',
  announcement: 'Listen to an announcement.',
  academicTalk: 'Listen to part of a talk in {course} class.',
  academicTalkNoCourse: 'Listen to part of a talk.',
}

export function isVoiceRole(key: string): key is VoiceRole {
  return Object.prototype.hasOwnProperty.call(VOICES, key)
}

/** Maps a JSON voice key or speaker label to a casting role. */
export function toVoiceRole(key: string | undefined, fallback: VoiceRole = 'female_adult'): VoiceRole {
  const k = (key ?? '').trim().toLowerCase()
  if (!k) return fallback
  if (isVoiceRole(k)) return k
  const mapped = SPEAKER_VOICES[k]
  if (mapped) return mapped
  const young = k.includes('young')
  if (k.includes('female') || k.includes('woman')) return young ? 'female_young' : 'female_adult'
  if (k.includes('male') || k.includes('man')) return young ? 'male_young' : 'male_adult'
  return fallback
}
