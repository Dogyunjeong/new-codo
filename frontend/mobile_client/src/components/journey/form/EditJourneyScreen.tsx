import React from 'react'
import { useTranslation } from 'react-i18next'
import { toJourneyFormValues } from '../../../hooks/journey/form/journeyFormValues'
import { getJourneyHref, MY_JOURNEYS_HREF } from '../../../hooks/journey/form/journeyHrefs'
import { useJourneyToEdit } from '../../../hooks/journey/form/useJourneyToEdit'
import { useGoBackOr } from '../../../hooks/useGoBackOr'
import { EmptyState } from '../../common/EmptyState'
import { ErrorState } from '../../common/ErrorState'
import { JourneyForm } from './JourneyForm'
import { JourneyFormFrame } from './JourneyFormFrame'
import { JourneyFormSkeleton } from './JourneyFormSkeleton'

interface EditJourneyScreenProps {
  journeyId: string
}

export const EditJourneyScreen: React.FC<EditJourneyScreenProps> = ({ journeyId }) => {
  const { t } = useTranslation()
  const { journeyState, retry } = useJourneyToEdit(journeyId)
  const closeToJourney = useGoBackOr(getJourneyHref(journeyId))
  const closeToMyJourneys = useGoBackOr(MY_JOURNEYS_HREF)
  const screenTitle = t('journey.form.edit.screenTitle')

  switch (journeyState.status) {
    case 'loading':
      return (
        <JourneyFormFrame title={screenTitle} onClose={closeToJourney}>
          <JourneyFormSkeleton />
        </JourneyFormFrame>
      )
    case 'failed':
      return (
        <JourneyFormFrame title={screenTitle} onClose={closeToJourney}>
          <ErrorState title={t('journey.form.loadFailedTitle')} onRetry={retry} />
        </JourneyFormFrame>
      )
    case 'notAvailable':
      return (
        <JourneyFormFrame title={screenTitle} onClose={closeToMyJourneys}>
          <EmptyState
            title={t('journey.form.notAvailable.title')}
            message={t('journey.form.notAvailable.message')}
          />
        </JourneyFormFrame>
      )
    case 'ready':
      return (
        <JourneyForm
          mode="edit"
          journeyId={journeyId}
          initialValues={toJourneyFormValues(journeyState.journey)}
          onClose={closeToJourney}
          onSaved={closeToJourney}
        />
      )
  }
}
