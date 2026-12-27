import type { VercelRequest, VercelResponse } from '@vercel/node'
import r_admin_consultation_requests from './_routes/admin/consultation-requests.js'
import r_auth_resend_verification from './_routes/auth/resend-verification.js'
import r_tutors_submit_for_review from './_routes/tutors/submit-for-review.js'
import r_notifications_mark_read from './_routes/notifications/mark-read.js'
import r_speaking_club_requests from './_routes/speaking-club/requests.js'
import r_speaking_club_sessions_index from './_routes/speaking-club/sessions/index.js'
import r_consultation_requests from './_routes/consultation-requests.js'
import r_admin_pending_tutors from './_routes/admin/pending-tutors.js'
import r_admin_student_boosts from './_routes/admin/student-boosts.js'
import r_auth_forgot_password from './_routes/auth/forgot-password.js'
import r_students_badge_stats from './_routes/students/badge-stats.js'
import r_students_leaderboard from './_routes/students/leaderboard.js'
import r_admin_speaking_club from './_routes/admin/speaking-club.js'
import r_auth_reset_password from './_routes/auth/reset-password.js'
import r_admin_send_message from './_routes/admin/send-message.js'
import r_tutor_availability_index from './_routes/tutor-availability/index.js'
import r_admin_assignments from './_routes/admin/assignments.js'
import r_auth_verify_email from './_routes/auth/verify-email.js'
import r_admin_analytics from './_routes/admin/analytics.js'
import r_admin_referrals from './_routes/admin/referrals.js'
import r_admin_overview from './_routes/admin/overview.js'
import r_admin_students from './_routes/admin/students.js'
import r_gutenberg_text from './_routes/gutenberg-text.js'
import r_score_speaking from './_routes/score-speaking.js'
import r_student_boosts from './_routes/student-boosts.js'
import r_admin_banners_index from './_routes/admin/banners/index.js'
import r_admin_library_index from './_routes/admin/library/index.js'
import r_auth_register from './_routes/auth/register.js'
import r_notifications_index from './_routes/notifications/index.js'
import r_score_writing from './_routes/score-writing.js'
import r_test_feedback from './_routes/test-feedback.js'
import r_tutors_resume from './_routes/tutors/resume.js'
import r_admin_tutors_index from './_routes/admin/tutors/index.js'
import r_auth_session from './_routes/auth/session.js'
import r_explain_word from './_routes/explain-word.js'
import r_meet_invites_index from './_routes/meet-invites/index.js'
import r_referrals_me from './_routes/referrals/me.js'
import r_test_results from './_routes/test-results.js'
import r_admin_login from './_routes/admin/login.js'
import r_admin_music_index from './_routes/admin/music/index.js'
import r_assignments_index from './_routes/assignments/index.js'
import r_auth_logout from './_routes/auth/logout.js'
import r_students_xp from './_routes/students/xp.js'
import r_unsubscribe from './_routes/unsubscribe.js'
import r_admin_news_index from './_routes/admin/news/index.js'
import r_auth_login from './_routes/auth/login.js'
import r_transcribe from './_routes/transcribe.js'
import r_tutors_me from './_routes/tutors/me.js'
import r_bookings_index from './_routes/bookings/index.js'
import r_gutendex from './_routes/gutendex.js'
import r_auth_me from './_routes/auth/me.js'
import r_banners from './_routes/banners.js'
import r_library from './_routes/library.js'
import r_reviews_index from './_routes/reviews/index.js'
import r_tutors_index from './_routes/tutors/index.js'
import r_music from './_routes/music.js'
import r_news from './_routes/news.js'
import r_tts from './_routes/tts.js'
import r_speaking_club_sessions_id_join from './_routes/speaking-club/sessions/[id]/join.js'
import r_tutors_id_available_slots from './_routes/tutors/[id]/available-slots.js'
import r_admin_tutors_id_decision from './_routes/admin/tutors/[id]/decision.js'
import r_admin_users_id_suspend from './_routes/admin/users/[id]/suspend.js'
import r_tutor_availability_id from './_routes/tutor-availability/[id].js'
import r_bookings_id_complete from './_routes/bookings/[id]/complete.js'
import r_bookings_id_accept from './_routes/bookings/[id]/accept.js'
import r_bookings_id_cancel from './_routes/bookings/[id]/cancel.js'
import r_tutors_id_students from './_routes/tutors/[id]/students.js'
import r_tutors_id_reviews from './_routes/tutors/[id]/reviews.js'
import r_admin_banners_id from './_routes/admin/banners/[id].js'
import r_admin_library_id from './_routes/admin/library/[id].js'
import r_tutors_id_follow from './_routes/tutors/[id]/follow.js'
import r_admin_tutors_id from './_routes/admin/tutors/[id].js'
import r_tutors_id_stats from './_routes/tutors/[id]/stats.js'
import r_admin_music_id from './_routes/admin/music/[id].js'
import r_admin_users_id from './_routes/admin/users/[id].js'
import r_assignments_id from './_routes/assignments/[id].js'
import r_library_pdf_id from './_routes/library-pdf/[id].js'
import r_admin_news_id from './_routes/admin/news/[id].js'
import r_tutors_id_kpi from './_routes/tutors/[id]/kpi.js'
import r_users_handle from './_routes/users/[handle].js'
import r_media_kind_name from './_routes/media/[kind]/[name].js'

type ApiHandler = (
  req: VercelRequest,
  res: VercelResponse,
) => unknown | Promise<unknown>

const routes: { re: RegExp; keys: string[]; handler: ApiHandler }[] = [
  { re: new RegExp("^/api/admin/consultation-requests/?$"), keys: [], handler: r_admin_consultation_requests },
  { re: new RegExp("^/api/auth/resend-verification/?$"), keys: [], handler: r_auth_resend_verification },
  { re: new RegExp("^/api/tutors/submit-for-review/?$"), keys: [], handler: r_tutors_submit_for_review },
  { re: new RegExp("^/api/notifications/mark-read/?$"), keys: [], handler: r_notifications_mark_read },
  { re: new RegExp("^/api/speaking-club/requests/?$"), keys: [], handler: r_speaking_club_requests },
  { re: new RegExp("^/api/speaking-club/sessions/?$"), keys: [], handler: r_speaking_club_sessions_index },
  { re: new RegExp("^/api/consultation-requests/?$"), keys: [], handler: r_consultation_requests },
  { re: new RegExp("^/api/admin/pending-tutors/?$"), keys: [], handler: r_admin_pending_tutors },
  { re: new RegExp("^/api/admin/student-boosts/?$"), keys: [], handler: r_admin_student_boosts },
  { re: new RegExp("^/api/auth/forgot-password/?$"), keys: [], handler: r_auth_forgot_password },
  { re: new RegExp("^/api/students/badge-stats/?$"), keys: [], handler: r_students_badge_stats },
  { re: new RegExp("^/api/students/leaderboard/?$"), keys: [], handler: r_students_leaderboard },
  { re: new RegExp("^/api/admin/speaking-club/?$"), keys: [], handler: r_admin_speaking_club },
  { re: new RegExp("^/api/auth/reset-password/?$"), keys: [], handler: r_auth_reset_password },
  { re: new RegExp("^/api/admin/send-message/?$"), keys: [], handler: r_admin_send_message },
  { re: new RegExp("^/api/tutor-availability/?$"), keys: [], handler: r_tutor_availability_index },
  { re: new RegExp("^/api/admin/assignments/?$"), keys: [], handler: r_admin_assignments },
  { re: new RegExp("^/api/auth/verify-email/?$"), keys: [], handler: r_auth_verify_email },
  { re: new RegExp("^/api/admin/analytics/?$"), keys: [], handler: r_admin_analytics },
  { re: new RegExp("^/api/admin/referrals/?$"), keys: [], handler: r_admin_referrals },
  { re: new RegExp("^/api/admin/overview/?$"), keys: [], handler: r_admin_overview },
  { re: new RegExp("^/api/admin/students/?$"), keys: [], handler: r_admin_students },
  { re: new RegExp("^/api/gutenberg-text/?$"), keys: [], handler: r_gutenberg_text },
  { re: new RegExp("^/api/score-speaking/?$"), keys: [], handler: r_score_speaking },
  { re: new RegExp("^/api/student-boosts/?$"), keys: [], handler: r_student_boosts },
  { re: new RegExp("^/api/admin/banners/?$"), keys: [], handler: r_admin_banners_index },
  { re: new RegExp("^/api/admin/library/?$"), keys: [], handler: r_admin_library_index },
  { re: new RegExp("^/api/auth/register/?$"), keys: [], handler: r_auth_register },
  { re: new RegExp("^/api/notifications/?$"), keys: [], handler: r_notifications_index },
  { re: new RegExp("^/api/score-writing/?$"), keys: [], handler: r_score_writing },
  { re: new RegExp("^/api/test-feedback/?$"), keys: [], handler: r_test_feedback },
  { re: new RegExp("^/api/tutors/resume/?$"), keys: [], handler: r_tutors_resume },
  { re: new RegExp("^/api/admin/tutors/?$"), keys: [], handler: r_admin_tutors_index },
  { re: new RegExp("^/api/auth/session/?$"), keys: [], handler: r_auth_session },
  { re: new RegExp("^/api/explain-word/?$"), keys: [], handler: r_explain_word },
  { re: new RegExp("^/api/meet-invites/?$"), keys: [], handler: r_meet_invites_index },
  { re: new RegExp("^/api/referrals/me/?$"), keys: [], handler: r_referrals_me },
  { re: new RegExp("^/api/test-results/?$"), keys: [], handler: r_test_results },
  { re: new RegExp("^/api/admin/login/?$"), keys: [], handler: r_admin_login },
  { re: new RegExp("^/api/admin/music/?$"), keys: [], handler: r_admin_music_index },
  { re: new RegExp("^/api/assignments/?$"), keys: [], handler: r_assignments_index },
  { re: new RegExp("^/api/auth/logout/?$"), keys: [], handler: r_auth_logout },
  { re: new RegExp("^/api/students/xp/?$"), keys: [], handler: r_students_xp },
  { re: new RegExp("^/api/unsubscribe/?$"), keys: [], handler: r_unsubscribe },
  { re: new RegExp("^/api/admin/news/?$"), keys: [], handler: r_admin_news_index },
  { re: new RegExp("^/api/auth/login/?$"), keys: [], handler: r_auth_login },
  { re: new RegExp("^/api/transcribe/?$"), keys: [], handler: r_transcribe },
  { re: new RegExp("^/api/tutors/me/?$"), keys: [], handler: r_tutors_me },
  { re: new RegExp("^/api/bookings/?$"), keys: [], handler: r_bookings_index },
  { re: new RegExp("^/api/gutendex/?$"), keys: [], handler: r_gutendex },
  { re: new RegExp("^/api/auth/me/?$"), keys: [], handler: r_auth_me },
  { re: new RegExp("^/api/banners/?$"), keys: [], handler: r_banners },
  { re: new RegExp("^/api/library/?$"), keys: [], handler: r_library },
  { re: new RegExp("^/api/reviews/?$"), keys: [], handler: r_reviews_index },
  { re: new RegExp("^/api/tutors/?$"), keys: [], handler: r_tutors_index },
  { re: new RegExp("^/api/music/?$"), keys: [], handler: r_music },
  { re: new RegExp("^/api/news/?$"), keys: [], handler: r_news },
  { re: new RegExp("^/api/tts/?$"), keys: [], handler: r_tts },
  { re: new RegExp("^/api/speaking-club/sessions/([^/]+)/join/?$"), keys: ["id"], handler: r_speaking_club_sessions_id_join },
  { re: new RegExp("^/api/tutors/([^/]+)/available-slots/?$"), keys: ["id"], handler: r_tutors_id_available_slots },
  { re: new RegExp("^/api/admin/tutors/([^/]+)/decision/?$"), keys: ["id"], handler: r_admin_tutors_id_decision },
  { re: new RegExp("^/api/admin/users/([^/]+)/suspend/?$"), keys: ["id"], handler: r_admin_users_id_suspend },
  { re: new RegExp("^/api/tutor-availability/([^/]+)/?$"), keys: ["id"], handler: r_tutor_availability_id },
  { re: new RegExp("^/api/bookings/([^/]+)/complete/?$"), keys: ["id"], handler: r_bookings_id_complete },
  { re: new RegExp("^/api/bookings/([^/]+)/accept/?$"), keys: ["id"], handler: r_bookings_id_accept },
  { re: new RegExp("^/api/bookings/([^/]+)/cancel/?$"), keys: ["id"], handler: r_bookings_id_cancel },
  { re: new RegExp("^/api/tutors/([^/]+)/students/?$"), keys: ["id"], handler: r_tutors_id_students },
  { re: new RegExp("^/api/tutors/([^/]+)/reviews/?$"), keys: ["id"], handler: r_tutors_id_reviews },
  { re: new RegExp("^/api/admin/banners/([^/]+)/?$"), keys: ["id"], handler: r_admin_banners_id },
  { re: new RegExp("^/api/admin/library/([^/]+)/?$"), keys: ["id"], handler: r_admin_library_id },
  { re: new RegExp("^/api/tutors/([^/]+)/follow/?$"), keys: ["id"], handler: r_tutors_id_follow },
  { re: new RegExp("^/api/admin/tutors/([^/]+)/?$"), keys: ["id"], handler: r_admin_tutors_id },
  { re: new RegExp("^/api/tutors/([^/]+)/stats/?$"), keys: ["id"], handler: r_tutors_id_stats },
  { re: new RegExp("^/api/admin/music/([^/]+)/?$"), keys: ["id"], handler: r_admin_music_id },
  { re: new RegExp("^/api/admin/users/([^/]+)/?$"), keys: ["id"], handler: r_admin_users_id },
  { re: new RegExp("^/api/assignments/([^/]+)/?$"), keys: ["id"], handler: r_assignments_id },
  { re: new RegExp("^/api/library-pdf/([^/]+)/?$"), keys: ["id"], handler: r_library_pdf_id },
  { re: new RegExp("^/api/admin/news/([^/]+)/?$"), keys: ["id"], handler: r_admin_news_id },
  { re: new RegExp("^/api/tutors/([^/]+)/kpi/?$"), keys: ["id"], handler: r_tutors_id_kpi },
  { re: new RegExp("^/api/users/([^/]+)/?$"), keys: ["handle"], handler: r_users_handle },
  { re: new RegExp("^/api/media/([^/]+)/([^/]+)/?$"), keys: ["kind","name"], handler: r_media_kind_name },
]

export const config = {
  api: { bodyParser: false },
  maxDuration: 60,
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  const contentType = String(req.headers['content-type'] || '')
  if (contentType.includes('multipart/form-data')) return undefined
  if (req.body !== undefined) return req.body
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (!text) return {}
  if (contentType.includes('application/json') || text.startsWith('{') || text.startsWith('[')) {
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }
  return text
}

function pathnameOf(req: VercelRequest): string {
  const routeQ = req.query.__route
  if (routeQ) {
    const raw = Array.isArray(routeQ) ? routeQ.join('/') : String(routeQ)
    const cleaned = decodeURIComponent(raw).replace(/^\/+/, '')
    return cleaned ? `/api/${cleaned}` : '/api'
  }
  const headerPath = [req.headers['x-forwarded-uri'], req.headers['x-invoke-path'], req.headers['x-real-url']]
    .map((value) => (Array.isArray(value) ? value[0] : value))
    .find((value) => typeof value === 'string' && value.startsWith('/api/'))
  if (headerPath) return String(headerPath).split('?')[0]
  const url = req.url || '/'
  const pathOnly = url.split('?')[0]
  if (pathOnly.startsWith('/api/') && pathOnly !== '/api/' && pathOnly !== '/api/index') return pathOnly
  const pathQ = req.query.path
  const segs = Array.isArray(pathQ) ? pathQ : pathQ ? [String(pathQ)] : []
  return segs.length ? `/api/${segs.join('/')}` : '/api'
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const pathname = pathnameOf(req)
  const match = routes.find((route) => route.re.test(pathname))
  if (!match) {
    res.status(404).json({ error: `No API handler for ${pathname}` })
    return
  }

  const captured = pathname.match(match.re)
  const params: Record<string, string> = {}
  match.keys.forEach((key, i) => {
    params[key] = decodeURIComponent(captured?.[i + 1] || '')
  })
  req.query = { ...req.query, ...params }

  const body = await readJsonBody(req)
  if (body !== undefined) req.body = body

  return match.handler(req, res)
}
