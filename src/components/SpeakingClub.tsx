import { Mic } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { speakingClubMeetings } from '../data/speakingClub'
import { useLanguage } from '../i18n/LanguageContext'

export default function SpeakingClub() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const goSignup = () => navigate('/start')

  return (
    <section id="speaking-club" className="bg-transparent py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="sr-only">{t('club.title')}</h2>
        <div className="flex flex-col items-start justify-between gap-5 rounded-[1.75rem] bg-brand px-5 py-5 shadow-lg shadow-brand/25 sm:flex-row sm:items-center sm:gap-8 sm:px-7 sm:py-6">
          <div className="flex min-w-0 items-start gap-4 sm:items-center">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm">
              <Mic className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {t('club.smallTitle')}
              </p>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/90 sm:text-[15px]">
                {t('club.smallBody')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={goSignup}
            className="inline-flex w-full shrink-0 items-center justify-center rounded-xl bg-white/25 px-7 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/35 sm:w-auto"
          >
            {t('club.button')}
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {speakingClubMeetings.map((meeting) => (
            <article
              key={meeting.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
            >
              <div className="relative">
                <img
                  src={meeting.image}
                  alt={t(meeting.imageAltKey)}
                  width={800}
                  height={450}
                  className="aspect-[16/9] w-full object-cover"
                />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
                  {meeting.level}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-bold tracking-tight text-ink">
                  {meeting.level} {t(meeting.groupKey)}
                </h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="shrink-0 text-muted">{t('club.topic')}</dt>
                    <dd className="text-right font-semibold text-ink">{t(meeting.topicKey)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="shrink-0 text-muted">{t('club.speaker')}</dt>
                    <dd className="text-right font-semibold text-ink">{meeting.speaker}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
