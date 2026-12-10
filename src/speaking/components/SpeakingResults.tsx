import { useEffect, useMemo, useState } from 'react'
import type { ItemRecording, SpeakingSectionConfig } from '../types'
import { calculateSpeakingScore } from '../speakingScoring'
import {
  isAbort,
  scoreSpeakingItem,
  speakingResultItems,
  type ItemResult,
} from '../scoreSpeakingItems'

interface SpeakingResultsProps {
  config: SpeakingSectionConfig
  recordings: ItemRecording[]
  onRestart: () => void
  onExit: () => void
}

type ScoreStatus = 'analyzing' | 'ready' | 'partial'

export default function SpeakingResults({
  config,
  recordings,
  onRestart,
  onExit,
}: SpeakingResultsProps) {
  const allItems = useMemo(() => speakingResultItems(config), [config])

  const [status, setStatus] = useState<ScoreStatus>('analyzing')
  const [itemResults, setItemResults] = useState<ItemResult[]>([])
  const [progress, setProgress] = useState({ done: 0, total: allItems.length })
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    const map: Record<string, string> = {}
    for (const rec of recordings) {
      if (rec.blob && rec.blob.size > 0) {
        map[rec.itemId] = URL.createObjectURL(rec.blob)
      }
    }
    setAudioUrls(map)
    return () => {
      Object.values(map).forEach((url) => URL.revokeObjectURL(url))
    }
  }, [recordings])

  useEffect(() => {
    const controller = new AbortController()

    async function run() {
      setStatus('analyzing')
      setProgress({ done: 0, total: allItems.length })
      const next: ItemResult[] = []

      for (let i = 0; i < allItems.length; i++) {
        const item = allItems[i]
        try {
          next.push(
            await scoreSpeakingItem(
              item,
              recordings.find((r) => r.itemId === item.id),
              controller.signal,
            ),
          )
        } catch (err) {
          if (controller.signal.aborted || isAbort(err)) return
          next.push({ itemId: item.id, score: 3, error: 'Scoring failed — provisional mid score used.' })
        }
        if (controller.signal.aborted) return
        setProgress({ done: i + 1, total: allItems.length })
        setItemResults([...next])
      }

      setStatus(next.some((r) => r.error || r.asrError) ? 'partial' : 'ready')
    }

    void run()
    return () => controller.abort()
  }, [allItems, recordings])

  const result = useMemo(() => {
    const ordered = allItems.map((item) => {
      const found = itemResults.find((r) => r.itemId === item.id)
      return found?.score ?? 0
    })
    if (itemResults.length < allItems.length) {
      return calculateSpeakingScore(Array(allItems.length).fill(0))
    }
    return calculateSpeakingScore(ordered)
  }, [allItems, itemResults])

  if (status === 'analyzing' && itemResults.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center sm:px-6">
        <div
          className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-brand border-t-transparent"
          aria-hidden
        />
        <h2 className="mt-6 text-2xl font-bold text-ink">Analyzing your responses…</h2>
        <p className="mt-2 text-sm text-muted">
          Recognizing your speech and applying TOEFL Preparation-style speaking rubrics. This can
          take under a minute.
        </p>
        <p className="mt-4 text-xs text-muted">
          {progress.done} / {progress.total} items
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">
          Results
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink">Speaking Complete</h2>
        <p className="mt-2 text-sm text-muted">
          Listen &amp; Repeat is scored by word accuracy; interviews by the AI rubric.
        </p>
        {status === 'analyzing' && (
          <p className="mt-2 text-xs font-medium text-brand">
            Still scoring… {progress.done}/{progress.total}
          </p>
        )}
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4 rounded-3xl bg-brand-light p-6 text-center">
        <div>
          <p className="text-2xl font-bold text-ink">
            {status === 'analyzing' ? '—' : result.rawScore}
          </p>
          <p className="text-xs text-muted">Raw / {result.maxRaw}</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-brand">
            {status === 'analyzing' ? '—' : result.bandScore.toFixed(1)}
          </p>
          <p className="text-xs text-muted">Band (1–6)</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-ink">
            {status === 'analyzing' ? '—' : result.cefr}
          </p>
          <p className="text-xs text-muted">CEFR</p>
        </div>
      </div>

      <p className="mt-4 text-center text-xs leading-relaxed text-muted">
        Pronunciation isn&apos;t assessed directly — scores are based on the recognized
        text: accuracy, fluency, grammar, and content.
      </p>

      <ul className="mt-8 space-y-4">
        {allItems.map((item, index) => {
          const url = audioUrls[item.id]
          const scored = itemResults.find((r) => r.itemId === item.id)

          return (
            <li
              key={item.id}
              className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-brand">
                    Q{index + 1} · {item.label}
                  </p>
                  <p className="mt-1 text-sm text-ink">{item.prompt}</p>
                </div>
                <p className="rounded-xl bg-gray-50 px-3 py-2 text-sm font-semibold text-ink">
                  {scored ? `${scored.score}/5` : '…'}
                </p>
              </div>

              {url ? (
                <audio className="mt-3 w-full" controls src={url} />
              ) : (
                <p className="mt-3 text-xs text-muted">No audio captured</p>
              )}

              {!scored && (
                <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent"
                    aria-hidden
                  />
                  Recognizing speech…
                </div>
              )}

              {scored?.transcript !== undefined && (
                <div className="mt-3 rounded-xl bg-gray-50 px-3 py-2">
                  <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                    You said
                  </p>
                  <p className="mt-1 text-sm text-ink">
                    {scored.transcript || (
                      <span className="text-muted italic">No speech recognized</span>
                    )}
                  </p>
                </div>
              )}

              {scored?.repeat && (
                <div className="mt-3 text-sm text-ink">
                  <p>
                    <span className="font-semibold">
                      {Math.round(scored.repeat.accuracy * 100)}% word accuracy
                    </span>{' '}
                    <span className="text-muted">
                      · {scored.repeat.matchedWords}/{scored.repeat.referenceWords} words matched
                    </span>
                  </p>
                  {scored.repeat.missedWords.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-muted">Missed or changed:</span>
                      {scored.repeat.missedWords.map((word, i) => (
                        <span
                          key={`${word}-${i}`}
                          className="rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700"
                        >
                          {word}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {scored?.basics && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(
                    [
                      ['Words', scored.basics.wordCount],
                      ['Words / min', scored.basics.wordsPerMinute],
                      ['Fillers', scored.basics.fillerCount],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-gray-50 px-2 py-2 text-center">
                      <p className="text-base font-bold text-ink">{value}</p>
                      <p className="text-[11px] text-muted">{label}</p>
                    </div>
                  ))}
                </div>
              )}

              {scored?.ai ? (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['Fluency', scored.ai.fluencyCoherence],
                        ['Language', scored.ai.languageUse],
                        ['Topic', scored.ai.topicDevelopment],
                      ] as const
                    ).map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-xl bg-brand-light/60 px-2 py-2 text-center"
                      >
                        <p className="text-base font-bold text-ink">{value}</p>
                        <p className="text-[11px] text-muted">{label}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-ink">{scored.ai.feedback}</p>
                </div>
              ) : (
                scored?.basics && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
                    {scored.basics.notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                    <li className="text-xs text-muted">
                      Basic estimate from the transcript (AI rubric unavailable).
                    </li>
                  </ul>
                )
              )}

              {scored?.asrError && (
                <p className="mt-3 text-xs text-amber-700">{scored.asrError}</p>
              )}
              {scored?.error && (
                <p className="mt-3 text-xs text-amber-700">{scored.error}</p>
              )}
            </li>
          )
        })}
      </ul>

      {status === 'partial' && (
        <p className="mt-6 text-center text-xs text-amber-700">
          Some items could not be fully analyzed. Try again later.
        </p>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onExit}
          className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
        >
          Exit
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
        >
          Practice Again
        </button>
      </div>
    </div>
  )
}
