import { useRouter } from 'expo-router'
import React from 'react'
import { ScreenFrame } from '../../src/components/common/ScreenFrame'
import { journeyTestIds } from '../../src/components/journey/journeyTestIds'
import { MyJourneysContent } from '../../src/components/journey/MyJourneysContent'
import { MyJourneysHeader } from '../../src/components/journey/MyJourneysHeader'
import { useMyJourneys } from '../../src/hooks/journey/useMyJourneys'

export default function MyJourneysScreen() {
  const router = useRouter()
  const myJourneys = useMyJourneys()
  // The empty state has a New Journey button of its own.
  const isEmpty = myJourneys.journeys?.length === 0

  const openNewJourneyForm = () => router.push('/journey-form')

  const openJourney = (journeyId: string) =>
    router.push({ pathname: '/journey/[journeyId]', params: { journeyId } })

  return (
    <ScreenFrame testID={journeyTestIds.myJourneys.screen} edges={['top']}>
      <MyJourneysHeader onNewJourneyPress={isEmpty ? undefined : openNewJourneyForm} />
      <MyJourneysContent
        myJourneys={myJourneys}
        onJourneyPress={openJourney}
        onNewJourneyPress={openNewJourneyForm}
      />
    </ScreenFrame>
  )
}
