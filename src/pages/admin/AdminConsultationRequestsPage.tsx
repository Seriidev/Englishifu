import { useEffect, useState } from 'react'
import {
  fetchAdminConsultations,
  patchConsultationStatus,
} from '../../utils/adminPanelApi'
import AppSelect from '../../components/shared/AppSelect'

export default function AdminConsultationRequestsPage() {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([])
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    try {
      setRows(await fetchAdminConsultations())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
        Requests
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Submissions from the landing page form.
      </p>
      {error ? (
        <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {error}
        </p>
      ) : null}
      <div className="mt-4 space-y-3">
        {rows.map((row) => (
          <article
            key={String(row.id)}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">
                  {String(row.full_name)}
                </p>
                <p className="text-sm text-slate-500">
                  {String(row.email)} · {String(row.phone)}
                </p>
                <p className="mt-1 text-sm">
                  Goal: {String(row.learning_goal)}
                  {row.toefl_score ? ` · Score ${String(row.toefl_score)}` : ''}
                </p>
                {row.message ? (
                  <p className="mt-2 text-sm text-slate-600">
                    {String(row.message)}
                  </p>
                ) : null}
              </div>
              <AppSelect
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                value={String(row.status || 'new')}
                onChange={(next) => {
                  void patchConsultationStatus(Number(row.id), next).then(load)
                }}
                options={[
                  { value: 'new', label: 'new' },
                  { value: 'contacted', label: 'contacted' },
                  { value: 'closed', label: 'closed' },
                ]}
              />
            </div>
          </article>
        ))}
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
            No requests yet.
          </p>
        ) : null}
      </div>
    </div>
  )
}
