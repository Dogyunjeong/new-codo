import { useLocalSearchParams } from 'expo-router'
import { ProfileView } from '../../src/components/profile/view/ProfileView'
import { useAuth } from '../../src/contexts/AuthContext'
import { useGoBackOr } from '../../src/hooks/useGoBackOr'

export default function UserProfileRoute() {
  const { user } = useAuth()
  const { userId } = useLocalSearchParams<{ userId: string }>()

  const handleBackPress = useGoBackOr('/')

  return (
    <ProfileView
      key={userId}
      userId={userId}
      isOwnProfile={userId === user?.userId}
      onBackPress={handleBackPress}
    />
  )
}
