import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { studentBookingsPath } from '../utils/authStorage'

export default function StudyBookingsPage() {
  const { user, isLoading } = useAuth()

  if (isLoading) return null
  if (user?.role === 'student') {
    return <Navigate to={studentBookingsPath(user.handle)} replace />
  }
  return <Navigate to="/start" replace />
}
