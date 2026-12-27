import { useState, type FormEvent } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { submitConsultation } from '../../utils/adminPanelApi'
import { SUPPORT_COPY } from './infoContent'
import InfoLayout from './InfoLayout'

const fieldClass =
  'mt-1.5 w-full rounded-2xl border border-gray-200/80 bg-gray-50/80 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-gray-400 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/15'

export default function ContactSupportPage() {
  const { lang } = useLanguage()
  const copy = SUPPORT_COPY[lang]
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setState('sending')
    setError(null)
    try {
      await submitConsultation({
        fullName: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        learningGoal: 'Support',
        message: form.message.trim() || undefined,
      })
      setState('ok')
      setForm({ name: '', email: '', phone: '', message: '' })
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : copy.error)
    }
  }

  return (
    <InfoLayout>
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {copy.title}
      </h1>
      <p className="mt-6 text-base leading-relaxed text-ink/80">{copy.intro}</p>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-ink">{copy.channelsTitle}</h2>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/80">
          <li>
            Email:{' '}
            <a className="font-semibold text-brand hover:underline" href="mailto:support@englishcore.com">
              support@englishcore.com
            </a>
          </li>
          <li>
            Telegram:{' '}
            <a
              className="font-semibold text-brand hover:underline"
              href="https://t.me/englishcoree"
              target="_blank"
              rel="noreferrer"
            >
              @englishcoree
            </a>
          </li>
          <li>
            Instagram:{' '}
            <a
              className="font-semibold text-brand hover:underline"
              href="https://instagram.com/englishcore.tm"
              target="_blank"
              rel="noreferrer"
            >
              @englishcore.tm
            </a>
          </li>
        </ul>
      </section>

      <form
        onSubmit={(e) => void onSubmit(e)}
        className="mt-10 rounded-3xl border border-[#d7e3f8]/80 bg-white/90 p-5 shadow-sm sm:p-6"
      >
        <h2 className="text-xl font-bold text-ink">{copy.formTitle}</h2>
        <p className="mt-2 text-sm text-muted">{copy.formHint}</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-ink">
            {copy.name}
            <input
              required
              className={fieldClass}
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </label>
          <label className="block text-sm font-semibold text-ink">
            {copy.email}
            <input
              required
              type="email"
              className={fieldClass}
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            />
          </label>
        </div>

        <label className="mt-4 block text-sm font-semibold text-ink">
          {copy.phone}
          <input
            required
            className={fieldClass}
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-ink">
          {copy.message}
          <textarea
            required
            rows={5}
            className={fieldClass}
            value={form.message}
            onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
          />
        </label>

        <button
          type="submit"
          disabled={state === 'sending'}
          className="mt-5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {state === 'sending' ? copy.sending : copy.send}
        </button>

        {state === 'ok' ? (
          <p className="mt-3 text-sm font-medium text-emerald-700">{copy.sent}</p>
        ) : null}
        {state === 'error' ? (
          <p className="mt-3 text-sm font-medium text-red-600">{error ?? copy.error}</p>
        ) : null}
      </form>
    </InfoLayout>
  )
}
