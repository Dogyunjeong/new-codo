import { useRouter } from 'expo-router'
import React from 'react'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { EMPTY_JOURNEY_FORM_VALUES } from '../../../hooks/journey/form/journeyFormValues'
import {
  getJourneyHref,
  MY_JOURNEYS_HREF,
  useCloseJourneyForm,
} from '../../../hooks/journey/form/useCloseJourneyForm'
import { JourneyForm } from './JourneyForm'

export const NewJourneyScreen: React.FC = () => {
  const router = useRouter()
  const { isModalVisible: isNewStepWaiting } = useAddStepModal()
  const closeForm = useCloseJourneyForm(MY_JOURNEYS_HREF)

  const handleSaved = (journeyId: string) => {
    // New Step opened this form to get a journey, and picks up the new one itself.
    if (isNewStepWaiting) {
      closeForm()
      return
    }

    router.replace(getJourneyHref(journeyId))
  }

  return (
    <JourneyForm
      mode="create"
      initialValues={EMPTY_JOURNEY_FORM_VALUES}
      onClose={closeForm}
      onSaved={handleSaved}
    />
  )
}
