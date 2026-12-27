import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import SectionTitleHint from '../components/study/SectionTitleHint'
import TutorFiltersBar from '../components/study/tutors/TutorFiltersBar'
import TutorCard from '../components/study/tutors/TutorCard'
import TutorGridPagination from '../components/study/tutors/TutorGridPagination'
import {
  TUTOR_PRICE_PRESETS,
} from '../mocks/tutorListingsMock'
import type { TutorListingCard, TutorSortBy } from '../types/tutorListing'
import { fetchApprovedTutors } from '../utils/platformApi'

const PAGE_SIZE = 8
const FAV_KEY = 'englishcore_tutor_favorites_v1'

function loadFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    if (!raw) return new Set()
    return new Set(JSON.parse(raw) as string[])
  } catch {
    return new Set()
  }
}

function saveFavorites(ids: Set<string>) {
  localStorage.setItem(FAV_KEY, JSON.stringify([...ids]))
}

export default function FindTutorPage() {
  const [params, setParams] = useSearchParams()
  const [favorites, setFavorites] = useState(() => loadFavorites())
  const [tutors, setTutors] = useState<TutorListingCard[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void fetchApprovedTutors({ limit: 100 })
      .then((rows) => {
        if (!cancelled) setTutors(rows)
      })
      .catch(() => {
        if (!cancelled) setTutors([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const page = Math.max(1, Number(params.get('page') ?? '1') || 1)
  const specialization = params.get('specialization') ?? ''
  const priceLabel = params.get('price') ?? ''
  const minRating = Number(params.get('rating') ?? '0') || 0
  const availability = params.get('availability') ?? 'any'
  const language = params.get('language') ?? ''
  const sortBy = (params.get('sort') as TutorSortBy) || 'recommended'

  const filtered = useMemo(() => {
    let list = [...tutors]

    if (specialization) {
      list = list.filter((t) => t.specialtyTags.includes(specialization))
    }

    const preset = TUTOR_PRICE_PRESETS.find((p) => p.label === priceLabel)
    if (preset?.range) {
      const [min, max] = preset.range
      list = list.filter((t) => t.pricePerHour >= min && t.pricePerHour <= max)
    }

    if (minRating > 0) {
      list = list.filter((t) => t.rating >= minRating)
    }

    if (availability === 'online') {
      list = list.filter((t) => t.availabilityStatus === 'online')
    }

    if (language) {
      list = list.filter((t) => t.languages.includes(language))
    }

    const availabilityRank = { online: 0, busy: 1, away: 2 }

    switch (sortBy) {
      case 'price-low':
        list.sort((a, b) => a.pricePerHour - b.pricePerHour)
        break
      case 'price-high':
        list.sort((a, b) => b.pricePerHour - a.pricePerHour)
        break
      case 'rating':
        list.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount)
        break
      case 'availability':
        list.sort(
          (a, b) =>
            availabilityRank[a.availabilityStatus] -
            availabilityRank[b.availabilityStatus],
        )
        break
      default:
        list.sort((a, b) => {
          if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1
          return b.rating - a.rating
        })
    }

    return list
  }, [tutors, specialization, priceLabel, minRating, availability, language, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const setPage = (next: number) => {
    const n = new URLSearchParams(params)
    if (next <= 1) n.delete('page')
    else n.set('page', String(next))
    setParams(n, { replace: true })
  }

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      saveFavorites(next)
      return next
    })
  }

  return (
    <div className="space-y-5">
      <SectionTitleHint
        title="Find a Tutor"
        hint="Browse approved teachers, open a profile, and book a lesson."
      />

      <TutorFiltersBar />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">
          {filtered.length} tutor{filtered.length === 1 ? '' : 's'} found
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-12 text-center text-sm text-slate-500">
          Loading tutors…
        </div>
      ) : pageItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-semibold text-slate-900">
            {tutors.length === 0 ? 'No tutors yet' : 'No tutors match'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {tutors.length === 0
              ? 'Approved teachers will appear here for students.'
              : 'Try resetting filters to see more results.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
          {pageItems.map((tutor) => (
            <TutorCard
              key={tutor.id}
              tutor={tutor}
              isFavorited={favorites.has(tutor.id)}
              onFavorite={() => toggleFavorite(tutor.id)}
            />
          ))}
        </div>
      )}

      <TutorGridPagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  )
}
