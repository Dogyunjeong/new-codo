import type { StepDetails, StepExcerpt } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { CardIconButton } from './CardIconButton'
import type { StepTimeShown } from './getCategoryAndTime'
import { JourneyStepTiles } from './JourneyStepTiles'
import { PostCard } from './PostCard'
import { StepCardHeader } from './StepCardHeader'
import { StepContent } from './StepContent'
import { StepInspiredBy } from './StepInspiredBy'
import { StepJourneyLine } from './StepJourneyLine'
import { StepLink } from './StepLink'
import { StepPhotos } from './StepPhotos'
import { StepReactionCounts } from './StepReactionCounts'
import { StepRelateButton } from './StepRelateButton'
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
  /** Opens the step, from its text */
  onPress?: (step: StepDetails) => void
  onAuthorPress?: (step: StepDetails) => void
  onJourneyPress?: (step: StepDetails) => void
  onJourneyStepPress?: (step: StepDetails, journeyStepId: string) => void
  onHashtagPress?: (step: StepDetails, hashtag: string) => void
  onPhotoPress?: (step: StepDetails, photoIndex: number) => void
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
  onJourneyPress,
  onJourneyStepPress,
  onHashtagPress,
  onPhotoPress,
  onLinkPress,
  onLikePress,
  onCommentPress,
  onSavePress,
  onRelatePress,
  onInspiredByPress,
  onMorePress,
}) => {
  const { t } = useTranslation()
  const { author, journey, content, photoUrls, linkUrl, inspiredBy } = step
  const testIDs = { ...getFeedTestIDs(step.id), ...ownTestIDs }

  const actions = (
    <>
      <StepReactionCounts
        step={step}
        onLikePress={onLikePress}
        onCommentPress={onCommentPress}
        likeButtonTestID={testIDs.likeButton}
        commentButtonTestID={testIDs.commentButton}
        isWithYouTextShown={isWithYouTextShown}
      />
      <View style={styles.saveAndRelate}>
        {onSavePress && (
          <CardIconButton
            iconName="bookmark"
            isIconFilled={step.isSavedByMe}
            onPress={() => onSavePress(step)}
            accessibilityLabel={t('common.cards.save')}
            isSelected={step.isSavedByMe}
            testID={testIDs.saveButton}
          />
        )}
        {onRelatePress && (
          <StepRelateButton onPress={() => onRelatePress(step)} testID={testIDs.relateButton} />
        )}
      </View>
    </>
  )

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
          onMorePress={onMorePress}
          moreButtonTestID={testIDs.moreButton}
        />
      }
      actions={actions}
      quotes={quotes}
    >
      <StepContent content={content} onPress={onPress && (() => onPress(step))} />
      <StepPhotos
        photoUrls={photoUrls}
        onPhotoPress={onPhotoPress && ((photoIndex) => onPhotoPress(step, photoIndex))}
      />
      {!!linkUrl && <StepLink linkUrl={linkUrl} onPress={onLinkPress && (() => onLinkPress(step))} />}
      <StepTags
        step={step}
        onHashtagPress={onHashtagPress && ((hashtag) => onHashtagPress(step, hashtag))}
      />
      {photoUrls.length === 0 && (
        <JourneyStepTiles
          journeySteps={journeySteps}
          onStepPress={onJourneyStepPress && ((stepId) => onJourneyStepPress(step, stepId))}
        />
      )}
      {journey && isJourneyLineShown && (
        <StepJourneyLine journey={journey} onPress={onJourneyPress && (() => onJourneyPress(step))} />
      )}
    </PostCard>
  )
}

const styles = StyleSheet.create({
  saveAndRelate: {
    flexDirection: 'row',
    alignItems: 'center',
    // At the end of the row, also when it wraps
    marginLeft: 'auto',
  },
})
