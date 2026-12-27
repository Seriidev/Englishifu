import { useLanguage } from '../../i18n/LanguageContext'
import { INFO_PAGES, type InfoSlug } from './infoContent'
import InfoLayout, { InfoCta, InfoSections } from './InfoLayout'

export default function InfoPage({ slug }: { slug: InfoSlug }) {
  const { lang } = useLanguage()
  const copy = INFO_PAGES[lang][slug]

  return (
    <InfoLayout>
      {copy.comingSoon ? (
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">
          Coming soon
        </p>
      ) : null}
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {copy.title}
      </h1>
      <p className="mt-6 text-base leading-relaxed text-ink/80">{copy.intro}</p>
      <InfoSections sections={copy.sections} />
      {copy.cta ? <InfoCta label={copy.cta.label} to={copy.cta.to} /> : null}
    </InfoLayout>
  )
}
