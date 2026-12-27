import { useLocalSearchParams, useRouter } from 'expo-router'
import { ProfileView } from '../../src/components/profile/view/ProfileView'
import { useAuth } from '../../src/contexts/AuthContext'

export default function UserProfileRoute() {
  const router = useRouter()
  const { user } = useAuth()
  const { userId } = useLocalSearchParams<{ userId: string }>()

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    // A link opened directly in the browser has no earlier screen.
    router.replace('/')
  }

  return (
    <ProfileView
      key={userId}
      userId={userId}
      isOwnProfile={userId === user?.userId}
      onBackPress={handleBackPress}
    />
  )
}
