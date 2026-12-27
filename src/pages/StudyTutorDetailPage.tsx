import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import BookingCalendar from '../components/study/tutors/BookingCalendar'
import ConfirmBookingModal from '../components/study/tutors/ConfirmBookingModal'
import LeaveProfileReview from '../components/study/tutors/LeaveProfileReview'
import ReviewsList from '../components/study/tutors/ReviewsList'
import StudentTutorProfileHero from '../components/study/tutors/StudentTutorProfileHero'
import { getTutorProfileByHandle } from '../mocks/tutorProfileMock'
import type { AvailableSlot } from '../types/booking'
import type { TutorReview } from '../types/notifications'
import type { TutorListingCard } from '../types/tutorListing'
import { SKILL_LABELS, type TutorPublicProfile } from '../types/tutorProfile'
import { syncApiSession } from '../utils/bookingApi'
import {
  fetchApprovedTutors,
  fetchTutorProfileStats,
  fetchTutorReviews,
  setTutorFollow,
} from '../utils/platformApi'
import {
  readFollowedTutorIds,
  writeFollowedTutorIds,
} from '../utils/followStorage'

export default function StudyTutorDetailPage() {
  const { handle = '' } = useParams()
  const { user } = useAuth()
  const routeHandle = handle.replace(/^@/, '').toLowerCase()

  const [listing, setListing] = useState<TutorListingCard | null>(null)
  const [registered, setRegistered] = useState<TutorPublicProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)
  const [selectedTutorId, setSelectedTutorId] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [bookedFlash, setBookedFlash] = useState(false)
  const [authHint, setAuthHint] = useState<string | null>(null)
  const [avgRating, setAvgRating] = useState(0)
  const [reviewsCount, setReviewsCount] = useState(0)
  const [reviews, setReviews] = useState<TutorReview[]>([])
  const [alreadyReviewed, setAlreadyReviewed] = useState(false)
  const [viewerRating, setViewerRating] = useState<number | undefined>()
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewsTick, setReviewsTick] = useState(0)
  const followId = listing?.id ?? registered?.id ?? routeHandle
  const userId = user?.id ?? null
  const [following, setFollowing] = useState(() =>
    readFollowedTutorIds(userId).includes(followId),
  )
  const [classesCount, setClassesCount] = useState(0)
  const [followersCount, setFollowersCount] = useState(0)
  const [kpi, setKpi] = useState('—')

  useEffect(() => {
    setFollowing(readFollowedTutorIds(userId).includes(followId))
  }, [followId, userId])

  useEffect(() => {
    const tutorId = listing?.id ?? registered?.id
    if (!tutorId) return
    let cancelled = false
    void (async () => {
      try {
        if (user) await syncApiSession(user)
        const stats = await fetchTutorProfileStats(tutorId)
        if (cancelled) return
        setClassesCount(stats.classesCount)
        setFollowersCount(stats.followersCount)
        setKpi(stats.kpi)
        const localFollow = readFollowedTutorIds(userId).includes(tutorId)
        if (user?.role === 'student' && localFollow && !stats.following) {
          const synced = await setTutorFollow(tutorId, true)
          if (cancelled) return
          setFollowing(true)
          setFollowersCount(synced.followersCount)
          return
        }
        setFollowing(stats.following || localFollow)
      } catch {
        if (cancelled) return
        setClassesCount(0)
        setFollowersCount(0)
        setKpi('—')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [listing?.id, registered?.id, user, userId, reviewsTick])

  useEffect(() => {
    let cancelled = false
    setProfileLoading(true)
    void Promise.all([
      getTutorProfileByHandle(routeHandle),
      fetchApprovedTutors({ handle: routeHandle }).catch(
        () => [] as TutorListingCard[],
      ),
    ]).then(([profile, tutors]) => {
      if (cancelled) return
      setRegistered(profile)
      const found =
        tutors.find((t) => t.handle.toLowerCase() === routeHandle) ?? null
      setListing(found)
      if (profile) {
        setAvgRating(profile.averageRating)
        setReviewsCount(profile.reviewsCount)
      } else if (found) {
        setAvgRating(found.rating)
        setReviewsCount(found.reviewsCount)
      }
      setProfileLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [routeHandle])

  useEffect(() => {
    let cancelled = false
    setReviewsLoading(true)
    void fetchTutorReviews(routeHandle)
      .then((data) => {
        if (cancelled) return
        setReviews(data.reviews)
        setAvgRating(data.averageRating)
        setReviewsCount(data.totalReviews)
        const mine = user
          ? data.reviews.find((r) => r.student_id === user.id)
          : undefined
        setAlreadyReviewed(
          Boolean(data.alreadyReviewed) || Boolean(mine),
        )
        setViewerRating(
          data.viewerRating ?? mine?.rating,
        )
      })
      .catch(() => {
        if (cancelled) return
        setReviews([])
        setAlreadyReviewed(false)
        setViewerRating(undefined)
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [routeHandle, reviewsTick, user])

  if (profileLoading) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
        Loading…
      </div>
    )
  }

  if (!registered && !listing) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Tutor not found</h2>
        <p className="mt-2 text-sm text-slate-500">
          We couldn&apos;t find a tutor for @{routeHandle}.
        </p>
        <Link
          to="/study/tutors"
          className="mt-6 inline-flex rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Back to Find a Tutor
        </Link>
      </div>
    )
  }

  const fullName = registered?.fullName ?? listing?.fullName ?? 'Tutor'
  const avatarUrl = registered?.avatarUrl ?? listing?.avatarUrl
  const isVerified = registered ? true : Boolean(listing?.isVerified)
  const hourlyRateUsd = registered?.hourlyRateUsd ?? listing?.pricePerHour
  const tags =
    listing?.specialtyTags?.length
      ? listing.specialtyTags
      : (registered?.specializations ?? []).map((s) => SKILL_LABELS[s.skillTag])
  const aboutMe =
    registered?.aboutMe?.trim() ||
    `${fullName} is a teacher on Englishcore. Book a lesson to start preparing together.`
  const availabilityStatus = listing?.availabilityStatus ?? 'away'

  const toggleFollow = () => {
    const tutorId = listing?.id ?? registered?.id ?? followId
    setFollowing((prev) => {
      const ids = readFollowedTutorIds(userId)
      const next = prev
        ? ids.filter((id) => id !== tutorId)
        : [...ids, tutorId]
      writeFollowedTutorIds(userId, next)
      setFollowersCount((count) => Math.max(0, count + (prev ? -1 : 1)))
      if (user?.role === 'student') {
        void (async () => {
          try {
            await syncApiSession(user)
            const stats = await setTutorFollow(tutorId, !prev)
            setFollowing(stats.following)
            setFollowersCount(stats.followersCount)
            setClassesCount(stats.classesCount)
            setKpi(stats.kpi)
          } catch {
            /* local follow still applied */
          }
        })()
      }
      return !prev
    })
  }

  const openBookingPanel = () => {
    setBookedFlash(false)
    setAuthHint(null)
    setBookingOpen(true)
  }

  const onSlotSelected = async (slot: AvailableSlot, tutorId: string) => {
    setAuthHint(null)
    if (!user || user.role !== 'student') {
      setAuthHint('Sign in as a student to book this slot.')
      return
    }
    const synced = await syncApiSession(user)
    if (!synced.ok) {
      setAuthHint(synced.error)
      return
    }
    setSelectedSlot(slot)
    setSelectedTutorId(tutorId)
    setConfirmOpen(true)
  }

  return (
    <div className="space-y-5">
      <Link
        to="/study/tutors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to tutors
      </Link>

      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(17rem,0.8fr)]">
        <StudentTutorProfileHero
          fullName={fullName}
          avatarUrl={avatarUrl}
          isVerified={isVerified}
          availabilityStatus={availabilityStatus}
          tags={tags}
          rating={avgRating}
          reviewsCount={reviewsCount}
          pricePerHour={hourlyRateUsd}
          aboutMe={aboutMe}
          classesCount={classesCount}
          followersCount={followersCount}
          kpi={kpi}
          following={following}
          onFollow={toggleFollow}
          onBook={openBookingPanel}
          onWriteReview={
            user?.role === 'student' && !alreadyReviewed
              ? () => {
                  const target =
                    document.getElementById('leave-review') ??
                    document.getElementById('tutor-reviews')
                  target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              : undefined
          }
        />

        <div className="min-w-0 space-y-5">
          <LeaveProfileReview
            tutorHandle={routeHandle}
            tutorName={fullName}
            alreadyReviewed={Boolean(
              user && user.role === 'student' && alreadyReviewed,
            )}
            existingRating={viewerRating}
            onSubmitted={() => setReviewsTick((n) => n + 1)}
          />

          <section
            id="tutor-reviews"
            className="rounded-[24px] bg-white p-5 shadow-[0_10px_28px_rgba(0,0,0,0.08)] sm:p-6"
          >
            <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
              Reviews
            </h3>
            <ReviewsList
              reviews={reviews}
              averageRating={avgRating}
              totalReviews={reviewsCount}
              loading={reviewsLoading}
              emptyHint="No student reviews yet. Be the first to rate this teacher."
            />
          </section>
        </div>
      </div>

      {bookingOpen ? (
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">Pick a time</h3>
            <button
              type="button"
              onClick={() => setBookingOpen(false)}
              className="text-sm font-semibold text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          {bookedFlash ? (
            <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
              Request sent. The tutor needs to accept it. See it under{' '}
              <Link to="/study/bookings" className="underline">
                My bookings
              </Link>
              .
            </p>
          ) : null}
          {authHint ? (
            <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {authHint}
            </p>
          ) : null}
          <BookingCalendar
            tutorHandle={routeHandle}
            refreshKey={refreshKey}
            onSlotSelected={(slot, tutorId) => {
              void onSlotSelected(slot, tutorId)
            }}
          />
        </section>
      ) : null}

      <ConfirmBookingModal
        open={confirmOpen}
        tutorName={fullName}
        tutorId={selectedTutorId}
        slot={selectedSlot}
        onClose={() => setConfirmOpen(false)}
        onBooked={() => {
          setConfirmOpen(false)
          setSelectedSlot(null)
          setBookedFlash(true)
          setRefreshKey((k) => k + 1)
        }}
        onConflict={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  )
}
