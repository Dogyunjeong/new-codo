import type { StepWithOutcome } from '@base/shared-types'
import React from 'react'
import type { StepActions } from '../../../../hooks/feed/useStepActions'
import { StepCard } from '../../../cards/StepCard'
import { RelatedPeopleQuote } from '../../../related-steps/RelatedPeopleQuote'
import { journeyStepsTestIds } from './journeyStepsTestIds'

interface JourneyStepCardProps {
  step: StepWithOutcome
  /** On an own step the count is only text, and there is no Relate. */
  isOwnStep: boolean
  viewerId?: string
  stepActions: StepActions
  onMenuPress: (step: StepWithOutcome) => void
  onSeveralRelatedPeoplePress: (stepId: string) => void
}

/** Home's post card on the page of its journey: with the day it happened, and who related to it. */
export const JourneyStepCard: React.FC<JourneyStepCardProps> = ({
  step,
  isOwnStep,
  viewerId,
  stepActions,
  onMenuPress,
  onSeveralRelatedPeoplePress,
}) => {
  const { id, author, linkUrl, inspiredBy, outcome } = step
  const openThisStep = () => stepActions.openStep(id)

  return (
    <StepCard
      step={step}
      timeShown="happened"
      isJourneyLineShown={false}
      onPress={openThisStep}
      onHashtagPress={openThisStep}
      onCommentPress={openThisStep}
      onAuthorPress={isOwnStep ? undefined : () => stepActions.openAuthor(author.userId)}
      onLinkPress={linkUrl ? () => stepActions.openLink(linkUrl) : undefined}
      onInspiredByPress={inspiredBy ? () => stepActions.openStep(inspiredBy.stepId) : undefined}
      onLikePress={isOwnStep ? undefined : () => stepActions.toggleStepLiked(step)}
      onRelatePress={isOwnStep ? undefined : () => stepActions.relateToStep(id)}
      onMorePress={() => onMenuPress(step)}
      footer={
        outcome.peopleCount > 0 && (
          <RelatedPeopleQuote
            outcome={outcome}
            readerId={viewerId}
            onStepPress={stepActions.openStep}
            onSeveralPeoplePress={() => onSeveralRelatedPeoplePress(id)}
            testID={journeyStepsTestIds.relatedPeople(id)}
          />
        )
      }
      testIDs={{
        card: journeyStepsTestIds.card(id),
        moreButton: journeyStepsTestIds.menuButton(id),
        likeButton: journeyStepsTestIds.likeButton(id),
        commentButton: journeyStepsTestIds.commentButton(id),
      }}
    />
  )
}
