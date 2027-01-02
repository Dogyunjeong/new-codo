import type { StepWithNeighbors } from '@base/shared-types'
import React from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { StepCard } from '../../cards/StepCard'
import { RelatedPeopleQuote } from '../../related-steps/RelatedPeopleQuote'
import { feedTestIds } from '../feedTestIds'

interface StepDetailCardProps {
  step: StepWithNeighbors
  isOwnStep: boolean
  onCommentPress: () => void
  onRelatePress: () => void
  onRelatedStepsPress: () => void
}

/** Not those of Home, whose card of the same step can still be mounted behind this screen. */
const CARD_TEST_IDS = {
  card: feedTestIds.stepDetail.card,
  likeButton: feedTestIds.stepDetail.likeButton,
  commentButton: feedTestIds.stepDetail.commentButton,
  saveButton: feedTestIds.stepDetail.saveButton,
  relateButton: feedTestIds.stepDetail.relateButton,
}

/** The card of Home, with Save and the people who related to the step. */
export const StepDetailCard: React.FC<StepDetailCardProps> = ({
  step,
  isOwnStep,
  onCommentPress,
  onRelatePress,
  onRelatedStepsPress,
}) => {
  const {
    openAuthor,
    openJourney,
    openLink,
    openPartnerApp,
    openStep,
    toggleStepLiked,
    toggleStepSaved,
  } = useStepActions()
  const { user } = useAuth()
  const { author, journey, source, linkUrl, inspiredBy, outcome } = step
  const hasRelatedPeople = outcome.people.length > 0

  // People can't be with themselves, save or relate to their own step.
  const actionsForOthers = isOwnStep
    ? {}
    : {
        onLikePress: () => toggleStepLiked(step),
        onSavePress: () => toggleStepSaved(step),
        onRelatePress,
      }

  return (
    <StepCard
      step={step}
      timeShown="happened"
      isWithYouTextShown={!isOwnStep}
      testIDs={CARD_TEST_IDS}
      onAuthorPress={() => openAuthor(author.userId)}
      onSourcePress={source ? () => openPartnerApp(source) : undefined}
      onJourneyPress={journey ? () => openJourney(journey.journeyId) : undefined}
      onLinkPress={linkUrl ? () => openLink(linkUrl) : undefined}
      onInspiredByPress={inspiredBy ? () => openStep(inspiredBy.stepId) : undefined}
      onCommentPress={onCommentPress}
      {...actionsForOthers}
      footer={
        hasRelatedPeople && (
          <RelatedPeopleQuote
            outcome={outcome}
            readerId={user?.userId}
            onStepPress={openStep}
            onSeveralPeoplePress={onRelatedStepsPress}
            testID={feedTestIds.stepDetail.relatedPeople}
          />
        )
      }
    />
  )
}
