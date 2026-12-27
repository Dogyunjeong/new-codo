import type { StepDetails } from '@base/shared-types'
import React, { memo } from 'react'
import { StepActions } from '../../hooks/feed/useStepActions'
import { StepCard } from '../cards/StepCard'

interface FeedStepCardProps {
  step: StepDetails
  stepActions: StepActions
  onMorePress: (step: StepDetails) => void
}

/** Connects a card to what its parts do. Memoized, so a like renders one card and not the list. */
export const FeedStepCard = memo<FeedStepCardProps>(function FeedStepCard({
  step,
  stepActions,
  onMorePress,
}) {
  const { journey, linkUrl, inspiredBy } = step
  const openThisStep = () => stepActions.openStep(step.id)

  return (
    <StepCard
      step={step}
      onPress={openThisStep}
      onPhotoPress={openThisStep}
      onHashtagPress={openThisStep}
      onCommentPress={openThisStep}
      onAuthorPress={() => stepActions.openAuthor(step.author.userId)}
      onJourneyPress={journey ? () => stepActions.openJourney(journey.journeyId) : undefined}
      onLinkPress={linkUrl ? () => stepActions.openLink(linkUrl) : undefined}
      onInspiredByPress={inspiredBy ? () => stepActions.openStep(inspiredBy.stepId) : undefined}
      onLikePress={() => stepActions.toggleStepLiked(step)}
      onRelatePress={() => stepActions.relateToStep(step.id)}
      onMorePress={() => onMorePress(step)}
    />
  )
})
