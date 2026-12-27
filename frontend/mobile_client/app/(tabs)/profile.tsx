import { ProfileView } from '../../src/components/profile/view/ProfileView'
import { useAuth } from '../../src/contexts/AuthContext'

export default function OwnProfileRoute() {
  const { user } = useAuth()

  // For a moment after signing out, before the login screen takes over.
  if (!user) {
    return null
  }

  return <ProfileView key={user.userId} userId={user.userId} isOwnProfile />
}
