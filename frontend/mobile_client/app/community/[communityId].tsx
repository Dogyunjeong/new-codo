import { useLocalSearchParams } from 'expo-router'
import { CommunityScreen } from '../../src/components/communities/CommunityScreen'

export default function CommunityRoute() {
  const { communityId } = useLocalSearchParams<{ communityId: string }>()

  // The key gives every community a fresh page when only the address changes.
  return <CommunityScreen key={communityId} communityId={communityId} />
}
