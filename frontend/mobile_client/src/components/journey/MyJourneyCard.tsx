import type { OwnJourney } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { CardActionPill } from '../cards/CardActionPill'
import { PostCard } from '../cards/PostCard'
import { StepReactionCounts } from '../cards/StepReactionCounts'
import { MyJourneyCardHeader } from './MyJourneyCardHeader'
import { MyJourneyLastStep } from './MyJourneyLastStep'
import { MyJourneyLatestAnswerQuote } from './MyJourneyLatestAnswerQuote'
import { MyJourneyStartingPoint } from './MyJourneyStartingPoint'
import { myJourneysTestIds } from './myJourneysTestIds'

export interface MyJourneyCardActions {
  onJourneyPress: (journeyId: string) => void
  onAddStepPress: (journeyId: string) => void
  onStepPress: (stepId: string) => void
}

interface MyJourneyCardProps extends MyJourneyCardActions {
  journey: OwnJourney
}

/** One journey on the My Journeys tab, as a post card of its last step. */
export const MyJourneyCard: React.FC<MyJourneyCardProps> = ({
  journey,
  onJourneyPress,
  onAddStepPress,
  onStepPress,
}) => {
  const { t } = useTranslation()
  const { id, title, lastStep, latestAnswer } = journey
  const addStepLabelKey = lastStep ? 'addStep' : 'addFirstStep'

  return (
    <PostCard
      accessibilityLabel={title}
      header={<MyJourneyCardHeader journey={journey} onPress={() => onJourneyPress(id)} />}
      actions={
        <>
          {lastStep && (
            <StepReactionCounts
              step={lastStep}
              onCommentPress={() => onStepPress(lastStep.id)}
              likeButtonTestID={myJourneysTestIds.likeCount(id)}
              commentButtonTestID={myJourneysTestIds.commentButton(id)}
            />
          )}
          <CardActionPill
            iconName="plus"
            label={t('journey.myJourneys.addStepButton')}
            accessibilityLabel={t(`journey.myJourneys.${addStepLabelKey}`, { title })}
            onPress={() => onAddStepPress(id)}
            testID={myJourneysTestIds.addStepButton(id)}
          />
        </>
      }
      quotes={
        latestAnswer && (
          <MyJourneyLatestAnswerQuote
            journeyId={id}
            latestAnswer={latestAnswer}
            onStepPress={onStepPress}
          />
        )
      }
    >
      {lastStep && <MyJourneyLastStep step={lastStep} onStepPress={onStepPress} />}
      {!lastStep && <MyJourneyStartingPoint />}
    </PostCard>
  )
}
