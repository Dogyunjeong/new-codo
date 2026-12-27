import { useLocalSearchParams } from 'expo-router'
import { EditJourneyScreen } from '../src/components/journey/form/EditJourneyScreen'
import { NewJourneyScreen } from '../src/components/journey/form/NewJourneyScreen'

type JourneyFormParams = {
  /** The journey to edit; without it the form creates a new one */
  journeyId?: string
}

export default function JourneyFormRoute() {
  const { journeyId } = useLocalSearchParams<JourneyFormParams>()

  if (journeyId) {
    return <EditJourneyScreen key={journeyId} journeyId={journeyId} />
  }

  return <NewJourneyScreen />
}
