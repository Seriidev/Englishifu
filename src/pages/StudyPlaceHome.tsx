import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { firstNameFromFullName } from '../utils/name'
import WelcomeBanner from '../components/study/home/WelcomeBanner'
import FullTestSimulationCard from '../components/study/home/FullTestSimulationCard'
import TestWeaknessCard from '../components/study/home/TestWeaknessCard'
import SkillResultsRow from '../components/study/home/SkillResultsRow'
import PracticeExercisesList from '../components/study/home/PracticeExercisesList'
import DashboardTutors from '../components/study/home/DashboardTutors'
import ToeflNewsCard from '../components/study/home/ToeflNewsCard'
import DashboardSpeakingClubs from '../components/study/home/DashboardSpeakingClubs'
import DashboardProgressCard from '../components/study/home/DashboardProgressCard'
import SkillRadarChart from '../components/study/home/SkillRadarChart'
import {
  mockPracticeExercises,
  mockSkillResults,
  mockToeflNews,
  mockWelcomeSlides,
} from '../mocks/studyPlaceMock'
import {
  loadFullTestResult,
  saveFullTestResult,
  type FullTestResult,
} from '../scoring/overallScoring'
import { buildTestAnalysis } from '../scoring/testAnalysis'
import {
  fetchLatestFullTestResult,
  fetchPublicBanners,
  fetchPublicNews,
} from '../utils/adminPanelApi'
import { fetchApprovedTutors } from '../utils/platformApi'
import { fetchBookings, syncApiSession } from '../utils/bookingApi'
import { buildStudyStats } from '../utils/studyProgressStats'
import type { StudyStatData } from '../types/studyPlace'
import type { TutorListingCard } from '../types/tutorListing'

export default function StudyPlaceHome() {
  const { user } = useAuth()
  const firstName = firstNameFromFullName(user?.fullName ?? 'Student')
  const [tutors, setTutors] = useState<TutorListingCard[]>([])
  const [stats, setStats] = useState<StudyStatData[]>(() =>
    buildStudyStats({ userId: user?.id ?? null, bookings: [] }),
  )
  const [fullResult, setFullResult] = useState<FullTestResult | null>(null)
  const analysis = useMemo(() => buildTestAnalysis(fullResult), [fullResult])
  const skillResults = fullResult
    ? [
        {
          id: 'reading',
          label: 'Reading',
          score: fullResult.reading.bandScore.toFixed(1),
        },
        {
          id: 'speaking',
          label: 'Speaking',
          score: fullResult.speaking.bandScore.toFixed(1),
        },
        {
          id: 'writing',
          label: 'Writing',
          score: fullResult.writing.bandScore.toFixed(1),
        },
        {
          id: 'listening',
          label: 'Listening',
          score: fullResult.listening.bandScore.toFixed(1),
        },
      ]
    : mockSkillResults

  const [bannerSlides, setBannerSlides] = useState(mockWelcomeSlides)
  const [newsItems, setNewsItems] = useState(
    mockToeflNews ? [mockToeflNews] : [],
  )

  useEffect(() => {
    const userId = user?.id ?? null
    setFullResult(userId ? loadFullTestResult(userId) : null)
    if (!userId) return
    let cancelled = false
    void fetchLatestFullTestResult()
      .then((remote) => {
        if (cancelled) return
        if (!remote || typeof remote !== 'object') {
          setFullResult(loadFullTestResult(userId))
          return
        }
        const result = remote as FullTestResult
        saveFullTestResult(result, userId)
        setFullResult(result)
      })
      .catch(() => {
        if (!cancelled) setFullResult(loadFullTestResult(userId))
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  useEffect(() => {
    const userId = user?.id ?? null
    setStats(buildStudyStats({ userId, bookings: [] }))
    if (!user || user.role !== 'student') return
    let cancelled = false
    void (async () => {
      try {
        await syncApiSession(user)
        const bookings = await fetchBookings('student')
        if (!cancelled) setStats(buildStudyStats({ userId, bookings }))
      } catch {
        if (!cancelled) setStats(buildStudyStats({ userId, bookings: [] }))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user])

  useEffect(() => {
    void fetchApprovedTutors({ limit: 8 })
      .then((rows) => setTutors(rows.slice(0, 4)))
      .catch(() => setTutors([]))
    void fetchPublicBanners().then((banners) => {
      if (!banners.length) return
      setBannerSlides(
        banners.map((b) => ({
          id: String(b.id),
          title: b.title,
          body: b.subtitle || '',
          backgroundColor: b.background_color || undefined,
          imageUrl: b.image_url || undefined,
          ctaLabel: b.cta_label || undefined,
          ctaLink: b.cta_link || undefined,
        })),
      )
    })
    void fetchPublicNews().then((posts) => {
      if (!posts.length) return
      setNewsItems(
        posts.map((p) => ({
          id: String(p.id),
          title: p.title,
          excerpt: p.body.slice(0, 160),
          body: p.body,
          imageUrl: p.cover_image_url || undefined,
        })),
      )
    })
  }, [])

  return (
    <div className="min-w-0 space-y-6">
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_18.5rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <WelcomeBanner firstName={firstName} slides={bannerSlides} />
          <FullTestSimulationCard />
          <SkillResultsRow results={skillResults} />
          <PracticeExercisesList items={mockPracticeExercises} />
          <TestWeaknessCard analysis={analysis} />
        </div>

        <div className="min-w-0 space-y-5">
          <DashboardTutors tutors={tutors} />
          <ToeflNewsCard news={newsItems} />
          <DashboardSpeakingClubs />
          <DashboardProgressCard stats={stats} />
          <SkillRadarChart axes={analysis.axes} />
        </div>
      </div>
    </div>
  )
}
