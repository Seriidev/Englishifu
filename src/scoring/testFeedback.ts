import type { FullTestResult } from './overallScoring'
import type { AiTestReport } from './testInsights'

/** AI coach diagnosis of a finished full test; null when AI is unavailable or slow. */
export async function requestTestFeedback(
  result: FullTestResult,
  language: string,
  timeoutMs = 45_000,
): Promise<AiTestReport | null> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch('/api/test-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...result, aiReport: undefined, language }),
      signal: controller.signal,
    })
    if (!response.ok) return null
    const report = (await response.json()) as AiTestReport
    return report.summary ? report : null
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}
