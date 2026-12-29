import type { StepDetails, StepExcerpt } from '@base/shared-types'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from './cardColors'
import { JourneyStepTiles } from './JourneyStepTiles'
import { StepCardHeader } from './StepCardHeader'
import { StepContent } from './StepContent'
import { StepInspiredBy } from './StepInspiredBy'
import { StepJourneyLine } from './StepJourneyLine'
import { StepLink } from './StepLink'
import { StepPhotos } from './StepPhotos'
import { StepReactionCounts } from './StepReactionCounts'
import { StepRelateButton } from './StepRelateButton'
import { StepTags } from './StepTags'

interface StepCardProps {
  step: StepDetails
  /** Earlier steps of the same journey. They show as tiles where the step has no photo. */
  journeySteps?: StepExcerpt[]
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
  onRelatePress?: (step: StepDetails) => void
  onInspiredByPress?: (step: StepDetails) => void
  onMorePress?: (step: StepDetails) => void
}

/** A step as a post. Without its callback a part is plain content; Relate and the menu are left out. */
export const StepCard: React.FC<StepCardProps> = ({
  step,
  journeySteps = [],
  onPress,
  onAuthorPress,
  onJourneyPress,
  onJourneyStepPress,
  onHashtagPress,
  onPhotoPress,
  onLinkPress,
  onLikePress,
  onCommentPress,
  onRelatePress,
  onInspiredByPress,
  onMorePress,
}) => {
  const styles = useThemedStyles(createStyles)
  const { id, author, journey, content, photoUrls, linkUrl, inspiredBy } = step

  return (
    <View
      style={styles.card}
      role="article"
      aria-label={[author.displayName, journey?.title].filter(Boolean).join(', ')}
      testID={testIds.feed.postCard(id)}
    >
      <StepCardHeader step={step} onAuthorPress={onAuthorPress} onMorePress={onMorePress} />

      <View style={styles.body}>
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
        {journey && (
          <StepJourneyLine journey={journey} onPress={onJourneyPress && (() => onJourneyPress(step))} />
        )}
      </View>

      <View style={styles.actions}>
        <StepReactionCounts
          step={step}
          onLikePress={onLikePress}
          onCommentPress={onCommentPress}
          likeButtonTestID={testIds.feed.likeButton(id)}
          commentButtonTestID={testIds.feed.commentButton(id)}
        />
        {onRelatePress && <StepRelateButton stepId={id} onPress={() => onRelatePress(step)} />}
      </View>

      {inspiredBy && (
        <View style={styles.inspiredBy}>
          <StepInspiredBy
            inspiredBy={inspiredBy}
            onPress={onInspiredByPress && (() => onInspiredByPress(step))}
          />
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      ...theme.shadows.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: getCardColors(theme).card,
    },
    body: {
      gap: theme.spacing.md,
      padding: theme.spacing.md,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: getCardColors(theme).divider,
    },
    inspiredBy: {
      paddingHorizontal: theme.spacing.md,
      paddingBottom: theme.spacing.md,
    },
  })
