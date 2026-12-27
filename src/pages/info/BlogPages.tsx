import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '../../i18n/LanguageContext'
import { BLOG_PAGES } from './infoContent'
import InfoLayout, { InfoSections } from './InfoLayout'

export function BlogIndexPage() {
  const { lang } = useLanguage()
  const copy = BLOG_PAGES[lang]

  return (
    <InfoLayout>
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {copy.title}
      </h1>
      <p className="mt-6 text-base leading-relaxed text-ink/80">{copy.intro}</p>
      <div className="mt-10 space-y-4">
        {copy.posts.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}`}
            className="block rounded-2xl border border-[#d7e3f8]/80 bg-white/80 p-5 shadow-sm transition hover:border-brand/40"
          >
            <p className="text-xs font-semibold text-muted">{post.date}</p>
            <h2 className="mt-2 text-lg font-bold text-ink">{post.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">{post.excerpt}</p>
          </Link>
        ))}
      </div>
    </InfoLayout>
  )
}

export function BlogArticlePage() {
  const { slug = '' } = useParams()
  const { lang } = useLanguage()
  const copy = BLOG_PAGES[lang]
  const post = copy.posts.find((item) => item.slug === slug)

  if (!post) {
    return (
      <InfoLayout>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          {copy.title}
        </h1>
        <p className="mt-6 text-sm leading-relaxed text-ink/80">
          {lang === 'ru'
            ? 'Такой статьи нет.'
            : lang === 'tm'
              ? 'Beýle ýazgy ýok.'
              : 'This article is not available.'}
        </p>
        <Link to="/blog" className="mt-6 inline-flex font-semibold text-brand hover:underline">
          {copy.title}
        </Link>
      </InfoLayout>
    )
  }

  return (
    <InfoLayout>
      <Link to="/blog" className="text-sm font-semibold text-brand hover:underline">
        {copy.title}
      </Link>
      <p className="mt-4 text-xs font-semibold text-muted">{post.date}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {post.title}
      </h1>
      <InfoSections sections={post.sections} />
    </InfoLayout>
  )
}
