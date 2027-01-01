import { useLocalSearchParams } from 'expo-router'
import { JourneyDetailScreen } from '../../src/components/journey/detail/JourneyDetailScreen'

export default function JourneyDetailRoute() {
  const { journeyId } = useLocalSearchParams<{ journeyId: string }>()

  // The key gives every journey a fresh page when only the address changes.
  return <JourneyDetailScreen key={journeyId} journeyId={journeyId} />
}
