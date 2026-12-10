import type {
  AcademicTalkItem,
  AnnouncementItem,
  ConversationItem,
  ListenAndChooseItem,
  ListeningPlayable,
  ListeningSpeaker,
} from './types'
import { cancelScript, playScript, type ScriptTurn } from './speechEngine'
import { NARRATOR_INTROS, toVoiceRole, type VoiceRole } from './voices'

/** Fallback when an item has no `voice` metadata (listen-and-choose). */
const DEFAULT_ROLE: VoiceRole = 'female_adult'

export interface TranscriptLine {
  /** Optional role label for the post-answer transcript only (never during play). */
  label?: string
  text: string
}

function roleForSpeakerId(
  speakerId: string,
  speakers: readonly ListeningSpeaker[] | undefined,
): VoiceRole {
  const match = speakers?.find((speaker) => speaker.id === speakerId)
  return toVoiceRole(match?.voice || speakerId, DEFAULT_ROLE)
}

function formatRoleLabel(role: string): string {
  return role
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function withArticle(noun: string): string {
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`
}

function narratorIntro(playable: ListeningPlayable): string | null {
  if (!NARRATOR_INTROS.enabled) return null
  switch (playable.kind) {
    case 'listen_to_a_conversation':
      return NARRATOR_INTROS.conversation
    case 'listen_to_an_announcement':
      return NARRATOR_INTROS.announcement
    case 'listen_to_an_academic_talk': {
      const course = playable.item.course?.trim()
      return course
        ? NARRATOR_INTROS.academicTalk.replace('{course}', withArticle(course))
        : NARRATOR_INTROS.academicTalkNoCourse
    }
    default:
      return null
  }
}

function dialogueTurns(playable: ListeningPlayable): ScriptTurn[] {
  if (playable.kind === 'listen_and_choose') {
    return [{ text: playable.item.heard_line, role: DEFAULT_ROLE, slot: 'solo' }]
  }
  if (playable.kind === 'listen_to_an_announcement') {
    const { speaker } = playable.item
    return [
      {
        text: playable.item.text,
        role: toVoiceRole(speaker.voice, DEFAULT_ROLE),
        slot: speaker.id || 'announcer',
      },
    ]
  }
  const speakers =
    playable.kind === 'listen_to_a_conversation' ? playable.item.speakers : undefined
  return playable.item.lines.map((line) => ({
    text: line.text,
    role: roleForSpeakerId(line.speaker, speakers),
    slot: line.speaker,
  }))
}

export function utterancesForItem(playable: ListeningPlayable): ScriptTurn[] {
  const turns = dialogueTurns(playable)
  const intro = narratorIntro(playable)
  return intro ? [{ text: intro, role: 'narrator', slot: '__narrator' }, ...turns] : turns
}

export function transcriptForItem(playable: ListeningPlayable): TranscriptLine[] {
  if (playable.kind === 'listen_and_choose') {
    return [{ text: playable.item.heard_line }]
  }
  if (playable.kind === 'listen_to_an_announcement') {
    return [{ text: playable.item.text }]
  }
  const speakers =
    playable.kind === 'listen_to_a_conversation' ? playable.item.speakers : undefined
  return playable.item.lines.map((line) => ({
    label: speakers
      ? formatRoleLabel(
          speakers.find((speaker) => speaker.id === line.speaker)?.role ?? line.speaker,
        )
      : formatRoleLabel(line.speaker),
    text: line.text,
  }))
}

export function contextForItem(playable: ListeningPlayable): string | undefined {
  if (playable.kind === 'listen_and_choose') return undefined
  if (playable.kind === 'listen_to_an_academic_talk') {
    const { course, setting } = playable.item
    return course ? `${setting} (${course})` : setting
  }
  return playable.item.setting
}

/**
 * Plays the item with one distinct voice per speaker (see `voices.ts`).
 * Speaker names/roles are never spoken — only the narrator intro and the line text.
 */
export async function playAudio(
  item:
    | ListeningPlayable
    | ListenAndChooseItem
    | ConversationItem
    | AnnouncementItem
    | AcademicTalkItem,
  signal?: AbortSignal,
): Promise<void> {
  await playScript(utterancesForItem(toPlayable(item)), signal)
}

export function cancelAudio(): void {
  cancelScript()
}

function isPlayable(
  item:
    | ListeningPlayable
    | ListenAndChooseItem
    | ConversationItem
    | AnnouncementItem
    | AcademicTalkItem,
): item is ListeningPlayable {
  return 'kind' in item && 'item' in item
}

function toPlayable(
  item:
    | ListeningPlayable
    | ListenAndChooseItem
    | ConversationItem
    | AnnouncementItem
    | AcademicTalkItem,
): ListeningPlayable {
  if (isPlayable(item)) return item
  if ('heard_line' in item) return { kind: 'listen_and_choose', item }
  if ('speakers' in item) return { kind: 'listen_to_a_conversation', item }
  if ('text' in item && 'speaker' in item) {
    return { kind: 'listen_to_an_announcement', item }
  }
  return { kind: 'listen_to_an_academic_talk', item }
}
