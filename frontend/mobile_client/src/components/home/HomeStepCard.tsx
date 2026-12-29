import type { StepDetails, StepStory } from '@base/shared-types'
import React, { memo } from 'react'
import type { StepActions } from '../../hooks/feed/useStepActions'
import { StepCard } from '../cards/StepCard'

interface HomeStepCardProps {
  story: StepStory
  /** On an own step the count is only text, and there is no Relate. */
  isOwnStep: boolean
  stepActions: StepActions
  onMorePress: (step: StepDetails) => void
}

/** Connects a post card to what its parts do. Memoized, so a like renders one card and not the list. */
export const HomeStepCard = memo<HomeStepCardProps>(function HomeStepCard({
  story,
  isOwnStep,
  stepActions,
  onMorePress,
}) {
  const { id, author, journey, journeySteps, linkUrl, inspiredBy } = story
  const openThisStep = () => stepActions.openStep(id)

  return (
    <StepCard
      step={story}
      journeySteps={journeySteps}
      onPress={openThisStep}
      onPhotoPress={openThisStep}
      onHashtagPress={openThisStep}
      onCommentPress={openThisStep}
      onAuthorPress={() => stepActions.openAuthor(author.userId)}
      onJourneyPress={journey ? () => stepActions.openJourney(journey.journeyId) : undefined}
      onJourneyStepPress={(_, journeyStepId) => stepActions.openStep(journeyStepId)}
      onLinkPress={linkUrl ? () => stepActions.openLink(linkUrl) : undefined}
      onInspiredByPress={inspiredBy ? () => stepActions.openStep(inspiredBy.stepId) : undefined}
      onLikePress={isOwnStep ? undefined : () => stepActions.toggleStepLiked(story)}
      onRelatePress={isOwnStep ? undefined : () => stepActions.relateToStep(id)}
      onMorePress={() => onMorePress(story)}
    />
  )
})
