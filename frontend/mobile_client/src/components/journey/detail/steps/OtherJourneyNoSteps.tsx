import React from 'react'
import { useTranslation } from 'react-i18next'
import { JourneyNoteCard } from '../../JourneyNoteCard'
import { journeyStepsTestIds } from './journeyStepsTestIds'

interface OtherJourneyNoStepsProps {
  ownerFirstName: string
}

/** Someone else's journey without a step the reader can see */
export const OtherJourneyNoSteps: React.FC<OtherJourneyNoStepsProps> = ({ ownerFirstName }) => {
  const { t } = useTranslation()
  const message = ownerFirstName
    ? t('journey.detail.noSteps.otherMessage', { name: ownerFirstName })
    : t('journey.detail.noSteps.otherMessageWithoutName')

  return (
    <JourneyNoteCard
      title={t('journey.detail.noSteps.title')}
      message={message}
      testID={journeyStepsTestIds.noSteps}
    />
  )
}
