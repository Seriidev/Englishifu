import { Link } from 'react-router-dom'
import { Star, User } from 'lucide-react'
import { MdVerified } from 'react-icons/md'
import type { TutorListingCard } from '../../../types/tutorListing'
import { toeflPreparationLabel } from '../../../utils/toeflLabel'
import { StatusBadge } from '../../shared/StatusBadge'

export interface TutorCardProps {
  tutor: TutorListingCard
  onFavorite: () => void
  isFavorited: boolean
  viewMode?: 'grid' | 'list'
}

function photoUrl(url?: string) {
  if (!url) return undefined
  return url.replace(/\/\d+(\?|$)/, '/480$1')
}

function TutorPhoto({
  tutor,
  className,
}: {
  tutor: TutorListingCard
  className: string
}) {
  const src = photoUrl(tutor.avatarUrl)
  if (src) {
    return (
      <img src={src} alt="" className={`object-cover object-top ${className}`} />
    )
  }
  return (
    <span
      className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}
    >
      <User className="h-12 w-12" aria-hidden />
    </span>
  )
}

function TutorCardBody({ tutor }: { tutor: TutorListingCard }) {
  const role = toeflPreparationLabel(tutor.positionLabel)
  const subjects = tutor.specialtyTags
    .map((tag) => toeflPreparationLabel(tag))
    .filter((tag) => tag.toLowerCase() !== role.toLowerCase())
    .slice(0, 2)

  return (
    <>
      <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900">
        {tutor.fullName}
        {tutor.isVerified ? (
          <MdVerified
            className="ml-1 inline h-4 w-4 align-[-2px] text-indigo-500"
            title="Verified tutor"
            aria-label="Verified tutor"
          />
        ) : null}
      </h3>
      <p className="mt-1 text-sm text-slate-500">{role}</p>
      {subjects.length > 0 ? (
        <p className="mt-2 text-sm text-slate-700">Teaches {subjects.join(', ')}</p>
      ) : null}

      <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-700">
        <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" aria-hidden />
        <span>
          {tutor.rating.toFixed(1)} · {tutor.reviewsCount}{' '}
          {tutor.reviewsCount === 1 ? 'review' : 'reviews'}
        </span>
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-900">
        ${tutor.pricePerHour} per hour
      </p>

      <Link
        to={`/study/tutors/${tutor.handle}`}
        className="mt-4 inline-flex w-fit rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-600 lg:w-full lg:justify-center"
      >
        Book a lesson
      </Link>
    </>
  )
}

export default function TutorCard({ tutor }: TutorCardProps) {
  return (
    <article className="flex min-h-36 flex-row overflow-hidden rounded-[24px] bg-white shadow-[0_10px_28px_rgba(0,0,0,0.12)] lg:min-h-0 lg:flex-col">
      <div className="relative w-28 shrink-0 self-stretch sm:w-40 md:w-48 lg:h-52 lg:w-full">
        <TutorPhoto tutor={tutor} className="absolute inset-0 h-full w-full" />
        <div className="absolute bottom-2 left-2">
          <StatusBadge status={tutor.availabilityStatus} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center p-3 sm:p-4 lg:justify-start">
        <TutorCardBody tutor={tutor} />
      </div>
    </article>
  )
}
