import type { FullTestResult, FullTestSection } from './overallScoring'
import { analyzeSections } from './testInsights'

export interface RoadmapStep {
  id: string
  titleKey: string
  bodyKey: string
  vars?: Record<string, string | number>
  href: string
  /** Study Place feature that needs a student account. */
  accountOnly: boolean
}

const PRACTICE: Record<
  FullTestSection,
  { href: string; titleKey: string; bodyKey: string }
> = {
  reading: {
    href: '/reading',
    titleKey: 'roadmap.practice.reading.title',
    bodyKey: 'roadmap.practice.reading.body',
  },
  listening: {
    href: '/listening',
    titleKey: 'roadmap.practice.listening.title',
    bodyKey: 'roadmap.practice.listening.body',
  },
  speaking: {
    href: '/speaking',
    titleKey: 'roadmap.practice.speaking.title',
    bodyKey: 'roadmap.practice.speaking.body',
  },
  writing: {
    href: '/writing',
    titleKey: 'roadmap.practice.writing.title',
    bodyKey: 'roadmap.practice.writing.body',
  },
}

const SECTIONS: FullTestSection[] = ['reading', 'listening', 'speaking', 'writing']

export function rankedSections(result: FullTestResult) {
  return SECTIONS.map((section) => ({
    section,
    band: result[section].bandScore,
  })).sort((a, b) => a.band - b.band || SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section))
}

function accountStep(
  id: string,
  loggedIn: boolean,
  path: string,
  titleKey: string,
  bodyKey: string,
): RoadmapStep {
  return {
    id,
    titleKey,
    bodyKey: loggedIn ? bodyKey : `${bodyKey}.guest`,
    href: loggedIn ? path : '/signup/student',
    accountOnly: !loggedIn,
  }
}

/** Full study plan from this result, using only features the platform actually has. */
export function buildStudyRoadmap(
  result: FullTestResult,
  loggedIn: boolean,
): RoadmapStep[] {
  const ranked = rankedSections(result)
  const weakest = ranked[0]
  const second = ranked[1]
  const steps: RoadmapStep[] = []

  steps.push({
    id: `focus-${weakest.section}`,
    ...PRACTICE[weakest.section],
    vars: { band: weakest.band.toFixed(1) },
    accountOnly: false,
  })

  if (second && second.band < 4.5 && second.section !== weakest.section) {
    steps.push({
      id: `focus-${second.section}`,
      ...PRACTICE[second.section],
      vars: { band: second.band.toFixed(1) },
      accountOnly: false,
    })
  }

  const topGap = analyzeSections(result).weak[0]
  if (topGap) {
    steps.push({
      id: 'skill-gap',
      titleKey: 'roadmap.gap.title',
      bodyKey: 'roadmap.gap.body',
      vars: { area: topGap.label, value: topGap.value },
      href: PRACTICE[topGap.section].href,
      accountOnly: false,
    })
  }

  steps.push(
    accountStep(
      'vocabulary',
      loggedIn,
      '/study/vocabulary',
      'roadmap.vocab.title',
      'roadmap.vocab.body',
    ),
  )
  steps.push(
    accountStep(
      'library',
      loggedIn,
      '/study/library',
      'roadmap.library.title',
      'roadmap.library.body',
    ),
  )

  if (result.speaking.bandScore < 4.5) {
    steps.push(
      accountStep(
        'club',
        loggedIn,
        '/study/speaking-club',
        'roadmap.club.title',
        'roadmap.club.body',
      ),
    )
  }

  if (result.writing.bandScore < 4.5) {
    steps.push(
      accountStep(
        'essay',
        loggedIn,
        '/study/essay',
        'roadmap.essay.title',
        'roadmap.essay.body',
      ),
    )
  }

  if (result.overallBandScore < 5) {
    steps.push(
      accountStep(
        'tutor',
        loggedIn,
        '/study/tutors',
        'roadmap.tutor.title',
        'roadmap.tutor.body',
      ),
    )
  }

  steps.push({
    id: 'retake',
    titleKey: 'roadmap.retake.title',
    bodyKey: 'roadmap.retake.body',
    href: '/full-test',
    accountOnly: false,
  })

  return steps
}
