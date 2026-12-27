import jsPDF from 'jspdf'
import type { FullTestResult } from '../scoring/overallScoring'
import { analyzeSections } from '../scoring/testInsights'
import { buildStudyRoadmap, rankedSections } from '../scoring/studyRoadmap'
import { translate } from '../i18n/dictionaries'

const SECTION_LABEL: Record<string, string> = {
  reading: 'Reading',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}

function ensureSpace(doc: jsPDF, y: number, need: number): number {
  if (y + need < 280) return y
  doc.addPage()
  return 24
}

function writeWrapped(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const lines = doc.splitTextToSize(text, maxWidth) as string[]
  for (const line of lines) {
    y = ensureSpace(doc, y, lineHeight)
    doc.text(line, x, y)
    y += lineHeight
  }
  return y
}

export function downloadResultsPDF(result: FullTestResult): void {
  const doc = new jsPDF()
  const t = (key: string, vars?: Record<string, string | number>) =>
    translate('en', key, vars)

  doc.setFontSize(20)
  doc.text('TOEFL Preparation Practice Test Results', 20, 24)

  doc.setFontSize(11)
  doc.setTextColor(80)
  doc.text(`Date: ${new Date(result.completedAt).toLocaleString()}`, 20, 38)
  doc.text(`Duration: ${result.testDurationMinutes} minutes`, 20, 46)

  doc.setTextColor(0)
  doc.setFontSize(14)
  doc.text(
    `Overall Band Score: ${result.overallBandScore.toFixed(1)} (${result.cefr})`,
    20,
    60,
  )

  doc.setFontSize(12)
  let y = 78
  const sections: [string, { rawScore: number; bandScore: number }][] = [
    ['Reading', result.reading],
    ['Listening', result.listening],
    ['Speaking', result.speaking],
    ['Writing', result.writing],
  ]

  doc.text('Section breakdown', 20, y)
  y += 10

  sections.forEach(([name, score]) => {
    doc.text(
      `${name}: Band ${score.bandScore.toFixed(1)}  (raw: ${score.rawScore})`,
      24,
      y,
    )
    y += 10
  })

  y += 6
  doc.setFontSize(13)
  doc.text('Where you are weak', 20, y)
  y += 8
  doc.setFontSize(11)

  const weakSections = rankedSections(result).filter((item) => item.band < 4)
  if (weakSections.length === 0) {
    y = writeWrapped(doc, t('results.weakNone'), 24, y, 166, 6)
  } else {
    for (const item of weakSections) {
      y = writeWrapped(
        doc,
        `${SECTION_LABEL[item.section]}: band ${item.band.toFixed(1)}`,
        24,
        y,
        166,
        6,
      )
    }
  }

  const { weak } = analyzeSections(result)
  if (weak.length > 0) {
    y += 4
    doc.setFontSize(12)
    y = ensureSpace(doc, y, 10)
    doc.text('Weak skills', 20, y)
    y += 8
    doc.setFontSize(11)
    for (const insight of weak.slice(0, 8)) {
      y = writeWrapped(
        doc,
        `${SECTION_LABEL[insight.section]} · ${insight.label}: ${insight.value}`,
        24,
        y,
        166,
        6,
      )
      if (insight.tip) {
        doc.setTextColor(80)
        y = writeWrapped(doc, insight.tip, 28, y, 162, 5.5)
        doc.setTextColor(0)
      }
    }
  }

  y += 6
  doc.setFontSize(13)
  y = ensureSpace(doc, y, 12)
  doc.text('Study roadmap', 20, y)
  y += 8
  doc.setFontSize(11)

  const steps = buildStudyRoadmap(result, false)
  steps.forEach((step, index) => {
    y = writeWrapped(
      doc,
      `${index + 1}. ${t(step.titleKey, step.vars)}`,
      24,
      y,
      166,
      6,
    )
    doc.setTextColor(80)
    y = writeWrapped(doc, t(step.bodyKey, step.vars), 28, y, 162, 5.5)
    doc.setTextColor(0)
    y += 2
  })

  y += 6
  y = ensureSpace(doc, y, 10)
  doc.setFontSize(9)
  doc.setTextColor(120)
  doc.text('Englishcore · Practice simulation (not an official ETS score report)', 20, y)

  doc.save(`toefl-results-${Date.now()}.pdf`)
}
