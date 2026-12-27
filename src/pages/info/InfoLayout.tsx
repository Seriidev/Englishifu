import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Footer from '../../components/Footer'
import Navbar from '../../components/Navbar'

export default function InfoLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="landing-shell min-h-svh">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pt-28 pb-12 sm:px-6 sm:pt-32 sm:pb-16">
        {children}
      </main>
      <Footer />
    </div>
  )
}

export function InfoSections({
  sections,
}: {
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[]
}) {
  return (
    <div className="mt-10 space-y-8">
      {sections.map((section) => (
        <section key={section.heading}>
          <h2 className="text-xl font-bold text-ink">{section.heading}</h2>
          <div className="mt-3 space-y-3">
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="text-sm leading-relaxed text-ink/80">
                {paragraph}
              </p>
            ))}
          </div>
          {section.bullets ? (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink/80">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  )
}

export function InfoCta({ label, to }: { label: string; to: string }) {
  return (
    <Link
      to={to}
      className="mt-10 inline-flex rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
    >
      {label}
    </Link>
  )
}
