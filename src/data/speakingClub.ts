export interface SpeakingClubMeeting {
  id: number
  level: string
  groupKey: string
  topicKey: string
  speaker: string
  image: string
  imageAltKey: string
}

export const speakingClubMeetings: SpeakingClubMeeting[] = [
  {
    id: 1,
    level: 'A2-B1',
    groupKey: 'club.group.elementary',
    topicKey: 'club.topic.trip',
    speaker: 'Serii',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80',
    imageAltKey: 'club.image.table',
  },
  {
    id: 2,
    level: 'B1-B2',
    groupKey: 'club.group.intermediate',
    topicKey: 'club.topic.travel',
    speaker: 'Sophia Lee',
    image: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=800&q=80',
    imageAltKey: 'club.image.friends',
  },
  {
    id: 3,
    level: 'B2-C1',
    groupKey: 'club.group.advanced',
    topicKey: 'club.topic.work',
    speaker: 'Emma Johnson',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80',
    imageAltKey: 'club.image.meeting',
  },
]
