/** Scores Speaking answers from an ASR transcript (no audio analysis). */

const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "that's": 'that is',
  "there's": 'there is',
  "what's": 'what is',
  "let's": 'let us',
  "i've": 'i have',
  "you've": 'you have',
  "we've": 'we have',
  "they've": 'they have',
  "i'll": 'i will',
  "you'll": 'you will',
  "we'll": 'we will',
  "they'll": 'they will',
  "it'll": 'it will',
  "i'd": 'i would',
  "you'd": 'you would',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "can't": 'can not',
  cannot: 'can not',
  "won't": 'will not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "couldn't": 'could not',
  "wouldn't": 'would not',
  "shouldn't": 'should not',
}

/** Apostrophe-less forms that are also real words, so they can't be expanded safely. */
const AMBIGUOUS_BARE = new Set(['ill', 'id', 'its', 'lets', 'well', 'were', 'wont', 'hell', 'shell', 'wed'])

const BARE_CONTRACTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(CONTRACTIONS)
    .map(([key, value]) => [key.replace(/'/g, ''), value] as const)
    .filter(([bare]) => !AMBIGUOUS_BARE.has(bare) && !(bare in CONTRACTIONS)),
)

const NUMBER_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
  'nineteen', 'twenty',
]

const FILLER = /^(um+|uh+|uhm+|er+|erm+|ah+|hmm+|mm+)$/

/** Lowercase words with contractions expanded, so "I'm", "im" and "I am" compare equal. */
export function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\b([ap])\.?\s?m\b\.?/g, '$1m')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/^'+|'+$/g, ''))
    .filter(Boolean)
    .flatMap((word) => {
      const expanded = CONTRACTIONS[word] ?? BARE_CONTRACTIONS[word]
      if (expanded) return expanded.split(' ')
      const n = Number(word)
      if (/^\d+$/.test(word) && n < NUMBER_WORDS.length) return [NUMBER_WORDS[n]!]
      return [word]
    })
}

export interface RepeatComparison {
  /** 0–1, i.e. 1 − word error rate (clamped). */
  accuracy: number
  /** 0–5 on the Listen & Repeat rubric. */
  score: number
  matchedWords: number
  referenceWords: number
  /** Reference words that were skipped or said differently. */
  missedWords: string[]
  /** Words said that are not in the reference. */
  extraWords: number
}

function repeatScoreFromAccuracy(accuracy: number, spokenWords: number): number {
  if (spokenWords === 0) return 0
  if (accuracy >= 0.95) return 5
  if (accuracy >= 0.8) return 4
  if (accuracy >= 0.6) return 3
  if (accuracy >= 0.35) return 2
  return 1
}

/** Word-level alignment (Levenshtein) between the target sentence and what was said. */
export function compareRepeat(reference: string, transcript: string): RepeatComparison {
  const ref = normalizeWords(reference)
  const hyp = normalizeWords(transcript).filter((word) => !FILLER.test(word))
  const rows = ref.length + 1
  const cols = hyp.length + 1
  const dist: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const same = ref[i - 1] === hyp[j - 1] ? 0 : 1
      dist[i]![j] = Math.min(dist[i - 1]![j]! + 1, dist[i]![j - 1]! + 1, dist[i - 1]![j - 1]! + same)
    }
  }

  let i = ref.length
  let j = hyp.length
  let matched = 0
  let extra = 0
  const missed: string[] = []
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dist[i]![j] === dist[i - 1]![j - 1]! + (ref[i - 1] === hyp[j - 1] ? 0 : 1)) {
      if (ref[i - 1] === hyp[j - 1]) matched += 1
      else missed.unshift(ref[i - 1]!)
      i -= 1
      j -= 1
    } else if (i > 0 && dist[i]![j] === dist[i - 1]![j]! + 1) {
      missed.unshift(ref[i - 1]!)
      i -= 1
    } else {
      extra += 1
      j -= 1
    }
  }

  const errors = dist[ref.length]![hyp.length]!
  const accuracy = ref.length === 0 ? 0 : Math.max(0, 1 - errors / ref.length)
  return {
    accuracy,
    score: repeatScoreFromAccuracy(accuracy, hyp.length),
    matchedWords: matched,
    referenceWords: ref.length,
    missedWords: missed,
    extraWords: extra,
  }
}

export interface InterviewBasics {
  wordCount: number
  wordsPerMinute: number
  fillerCount: number
  /** Unique words / all words (0–1). */
  lexicalVariety: number
  /** 0–5 rough estimate from length, fillers and variety. */
  score: number
  notes: string[]
}

/** Basic, transparent interview estimate used when AI rubric scoring is unavailable. */
export function assessInterview(transcript: string, durationSec: number): InterviewBasics {
  const all = normalizeWords(transcript)
  const fillers = all.filter((word) => FILLER.test(word)).length
  const words = all.filter((word) => !FILLER.test(word))
  const wordCount = words.length
  const minutes = Math.max(durationSec, 1) / 60
  const wordsPerMinute = Math.round(wordCount / minutes)
  const lexicalVariety = wordCount ? new Set(words).size / wordCount : 0
  const notes: string[] = []

  if (wordCount < 5) {
    return {
      wordCount,
      wordsPerMinute,
      fillerCount: fillers,
      lexicalVariety,
      score: wordCount === 0 ? 0 : 1,
      notes: ['Almost no speech was recognized. Answer in full sentences for the whole response time.'],
    }
  }

  let score = wordCount < 20 ? 1 : wordCount < 40 ? 2 : wordCount < 60 ? 3 : wordCount < 85 ? 4 : 5
  if (wordCount < 60) notes.push('Develop your answer more: aim for about 70–110 words in 45 seconds.')
  if (fillers / (wordCount + fillers) > 0.06) {
    score -= 1
    notes.push('Reduce fillers like "um" and "uh"; pause briefly instead.')
  }
  if (wordCount >= 40 && lexicalVariety < 0.45) {
    score -= 1
    notes.push('Vary your vocabulary; many words are repeated.')
  }
  if (notes.length === 0) notes.push('Good length and flow. Add specific examples to support your points.')

  return {
    wordCount,
    wordsPerMinute,
    fillerCount: fillers,
    lexicalVariety,
    score: Math.max(1, Math.min(5, score)),
    notes,
  }
}
