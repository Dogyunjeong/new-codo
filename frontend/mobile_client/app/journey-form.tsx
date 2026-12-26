import { useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { RoutePlaceholder } from '../src/components/navigation/RoutePlaceholder'

type JourneyFormParams = {
  /** The journey to edit; without it the form creates a new one */
  journeyId?: string
}

export default function JourneyFormRoute() {
  const { t } = useTranslation()
  const { journeyId } = useLocalSearchParams<JourneyFormParams>()

  if (journeyId) {
    return <RoutePlaceholder title={t('journey.editJourneyTitle')} />
  }

  return <RoutePlaceholder title={t('journey.newJourneyTitle')} />
}
