import { useRouter } from 'expo-router'
import React from 'react'
import { ScreenFrame } from '../../src/components/common/ScreenFrame'
import { MyJourneysContent } from '../../src/components/journey/MyJourneysContent'
import { MyJourneysHeader } from '../../src/components/journey/MyJourneysHeader'
import { myJourneysTestIds } from '../../src/components/journey/myJourneysTestIds'
import { useAddStepModal } from '../../src/contexts/AddStepModalContext'
import { useMyJourneys } from '../../src/hooks/journey/useMyJourneys'

export default function MyJourneysScreen() {
  const router = useRouter()
  const { showModal } = useAddStepModal()
  const myJourneys = useMyJourneys()
  // The empty state has a New Journey button of its own.
  const isEmpty = myJourneys.journeys?.length === 0

  const openNewJourneyForm = () => router.push('/journey-form')

  const openJourney = (journeyId: string) =>
    router.push({ pathname: '/journey/[journeyId]', params: { journeyId } })

  const openStep = (stepId: string) =>
    router.push({ pathname: '/step/[stepId]', params: { stepId } })

  return (
    <ScreenFrame testID={myJourneysTestIds.screen} edges={['top']}>
      <MyJourneysHeader onNewJourneyPress={isEmpty ? undefined : openNewJourneyForm} />
      <MyJourneysContent
        myJourneys={myJourneys}
        onNewJourneyPress={openNewJourneyForm}
        onJourneyPress={openJourney}
        onAddStepPress={(journeyId) => showModal({ journeyId })}
        onAnswerPress={openStep}
      />
    </ScreenFrame>
  )
}
