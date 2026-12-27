export type TeacherSpecialty = 'Reading' | 'Speaking' | 'Writing' | 'Listening'

export interface Teacher {
  id: number
  name: string
  handle: string
  title: string
  photo: string
  countryFlag: string
  specialization: string
  specialty: TeacherSpecialty
  /** Short bio shown on carousel card */
  bioKey: string
  /** Pill badge, e.g. "180+ lessons" */
  badgeKey: string
  experience: string
  lessonsCount: number
  isVerified: boolean
}

export const teachers: Teacher[] = [
  {
    id: 1,
    name: 'Michael Brown',
    handle: 'michaelbrown',
    title: 'IELTS, TOEFL Preparation Expert | Reading Coach',
    photo: 'https://i.pravatar.cc/600?img=12',
    countryFlag: '🇺🇸',
    specialization: 'TOEFL Preparation Expert',
    specialty: 'Reading',
    bioKey: 'teachers.t1.bio',
    badgeKey: 'teachers.t1.badge',
    experience: '8+ years',
    lessonsCount: 180,
    isVerified: true,
  },
  {
    id: 2,
    name: 'Sophia Lee',
    handle: 'sophialee',
    title: 'IELTS Expert | Speaking Coach',
    photo: 'https://i.pravatar.cc/600?img=5',
    countryFlag: '🇰🇷',
    specialization: 'IELTS Expert',
    specialty: 'Speaking',
    bioKey: 'teachers.t2.bio',
    badgeKey: 'teachers.t2.badge',
    experience: '6+ years',
    lessonsCount: 220,
    isVerified: true,
  },
  {
    id: 3,
    name: 'Emma Johnson',
    handle: 'emmajohnson',
    title: 'Speaking Coach | Fluency Expert',
    photo: 'https://i.pravatar.cc/600?img=9',
    countryFlag: '🇬🇧',
    specialization: 'Speaking Coach',
    specialty: 'Speaking',
    bioKey: 'teachers.t3.bio',
    badgeKey: 'teachers.t3.badge',
    experience: '10+ years',
    lessonsCount: 310,
    isVerified: true,
  },
  {
    id: 4,
    name: 'Daniel Kim',
    handle: 'danielkim',
    title: 'TOEFL Preparation Expert | Writing Coach',
    photo: 'https://i.pravatar.cc/600?img=15',
    countryFlag: '🇨🇦',
    specialization: 'TOEFL Preparation Expert',
    specialty: 'Writing',
    bioKey: 'teachers.t4.bio',
    badgeKey: 'teachers.t4.badge',
    experience: '5+ years',
    lessonsCount: 95,
    isVerified: false,
  },
]
