import type { StepDetails, StepExcerpt } from '@base/shared-types'
import React from 'react'
import { testIds } from '../../constants/testIds'
import type { StepTimeShown } from './getCategoryAndTime'
import { JourneyStepTiles } from './JourneyStepTiles'
import { PostCard } from './PostCard'
import { StepBody } from './StepBody'
import { StepCardActions } from './StepCardActions'
import { StepCardHeader } from './StepCardHeader'
import { StepInspiredBy } from './StepInspiredBy'
import { StepJourneyLine } from './StepJourneyLine'
import { StepTags } from './StepTags'

interface StepCardTestIDs {
  card: string
  moreButton: string
  likeButton: string
  commentButton: string
  saveButton: string
  relateButton: string
}

interface StepCardProps {
  step: StepDetails
  /** Earlier steps of the same journey. They show as tiles where the step has no photo. */
  journeySteps?: StepExcerpt[]
  /** `happened` shows the day the author picked instead of when the step was shared. */
  timeShown?: StepTimeShown
  /** False on the journey's own page */
  isJourneyLineShown?: boolean
  /** Writes "I'm With You" beside the heart, where one step has the screen to itself */
  isWithYouTextShown?: boolean
  /** More `StepQuote`s, below the step that inspired this one */
  footer?: React.ReactNode
  /** For a screen that can be open together with another card of the same step */
  testIDs?: Partial<StepCardTestIDs>
  /** Opens the step, from its text or a photo */
  onPress?: (step: StepDetails) => void
  onAuthorPress?: (step: StepDetails) => void
  /** Makes "from Woojoolearn" a link of its own, beside the author */
  onSourcePress?: (step: StepDetails) => void
  onJourneyPress?: (step: StepDetails) => void
  onJourneyStepPress?: (journeyStepId: string) => void
  onHashtagPress?: (step: StepDetails) => void
  onLinkPress?: (step: StepDetails) => void
  onLikePress?: (step: StepDetails) => void
  onCommentPress?: (step: StepDetails) => void
  onSavePress?: (step: StepDetails) => void
  onRelatePress?: (step: StepDetails) => void
  onInspiredByPress?: (step: StepDetails) => void
  onMorePress?: (step: StepDetails) => void
}

const getFeedTestIDs = (stepId: string): StepCardTestIDs => ({
  card: testIds.feed.postCard(stepId),
  moreButton: testIds.feed.moreButton(stepId),
  likeButton: testIds.feed.likeButton(stepId),
  commentButton: testIds.feed.commentButton(stepId),
  saveButton: testIds.feed.saveButton(stepId),
  relateButton: testIds.feed.relateButton(stepId),
})

/**
 * A step as a post. Without its callback a part is plain content; Save, Relate and the menu
 * are left out.
 */
export const StepCard: React.FC<StepCardProps> = ({
  step,
  journeySteps = [],
  timeShown,
  isJourneyLineShown = true,
  isWithYouTextShown,
  footer,
  testIDs: ownTestIDs,
  onPress,
  onAuthorPress,
  onSourcePress,
  onJourneyPress,
  onJourneyStepPress,
  onHashtagPress,
  onLinkPress,
  onLikePress,
  onCommentPress,
  onSavePress,
  onRelatePress,
  onInspiredByPress,
  onMorePress,
}) => {
  const { author, journey, photoUrls, inspiredBy } = step
  const testIDs = { ...getFeedTestIDs(step.id), ...ownTestIDs }

  const quotes = (inspiredBy || footer) && (
    <>
      {inspiredBy && (
        <StepInspiredBy
          inspiredBy={inspiredBy}
          onPress={onInspiredByPress && (() => onInspiredByPress(step))}
        />
      )}
      {footer}
    </>
  )

  return (
    <PostCard
      accessibilityLabel={[author.displayName, journey?.title].filter(Boolean).join(', ')}
      testID={testIDs.card}
      header={
        <StepCardHeader
          step={step}
          timeShown={timeShown}
          onAuthorPress={onAuthorPress}
          onSourcePress={onSourcePress}
          onMorePress={onMorePress}
          moreButtonTestID={testIDs.moreButton}
        />
      }
      actions={
        <StepCardActions
          step={step}
          isWithYouTextShown={isWithYouTextShown}
          onLikePress={onLikePress}
          onCommentPress={onCommentPress}
          onSavePress={onSavePress}
          onRelatePress={onRelatePress}
          testIDs={testIDs}
        />
      }
      quotes={quotes}
    >
      <StepBody
        step={step}
        onPress={onPress && (() => onPress(step))}
        onLinkPress={onLinkPress && (() => onLinkPress(step))}
      />
      <StepTags step={step} onHashtagPress={onHashtagPress && (() => onHashtagPress(step))} />
      {photoUrls.length === 0 && (
        <JourneyStepTiles journeySteps={journeySteps} onStepPress={onJourneyStepPress} />
      )}
      {journey && isJourneyLineShown && (
        <StepJourneyLine journey={journey} onPress={onJourneyPress && (() => onJourneyPress(step))} />
      )}
    </PostCard>
  )
}
