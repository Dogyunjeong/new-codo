import { useLocalSearchParams } from 'expo-router'
import { FollowListScreen } from '../../src/components/profile/follow/FollowListScreen'

type FollowListParams = {
  userId: string
  tab?: string
}

export default function FollowListRoute() {
  const { userId, tab } = useLocalSearchParams<FollowListParams>()

  return (
    <FollowListScreen userId={userId} initialTab={tab === 'followers' ? 'followers' : 'following'} />
  )
}
