import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from './cardColors'
import { StepCardHeader } from './StepCardHeader'
import { StepContent } from './StepContent'
import { StepHashtags } from './StepHashtags'
import { StepInspiredBy } from './StepInspiredBy'
import { StepJourneyLine } from './StepJourneyLine'
import { StepKindBadges } from './StepKindBadges'
import { getMarkedStepKinds } from './stepKinds'
import { StepLink } from './StepLink'
import { StepPhotos } from './StepPhotos'
import { StepReactionCounts } from './StepReactionCounts'
import { StepRelateButton } from './StepRelateButton'

interface StepCardProps {
  step: StepDetails
  /** Opens the step, from its text */
  onPress?: (step: StepDetails) => void
  onAuthorPress?: (step: StepDetails) => void
  onJourneyPress?: (step: StepDetails) => void
  onHashtagPress?: (step: StepDetails, hashtag: string) => void
  onPhotoPress?: (step: StepDetails, photoIndex: number) => void
  onLinkPress?: (step: StepDetails) => void
  onLikePress?: (step: StepDetails) => void
  onCommentPress?: (step: StepDetails) => void
  onRelatePress?: (step: StepDetails) => void
  onInspiredByPress?: (step: StepDetails) => void
  onMorePress?: (step: StepDetails) => void
}

/** A step in a feed. */
export const StepCard: React.FC<StepCardProps> = ({
  step,
  onPress,
  onAuthorPress,
  onJourneyPress,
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

  return (
    <View style={styles.card} testID={testIds.feed.postCard(step.id)}>
      <StepCardHeader step={step} onAuthorPress={onAuthorPress} onMorePress={onMorePress} />

      <View style={styles.body}>
        <StepKindBadges stepKinds={getMarkedStepKinds(step)} />
        <StepContent content={step.content} onPress={onPress && (() => onPress(step))} />
        <StepPhotos
          photoUrls={step.photoUrls}
          onPhotoPress={onPhotoPress && ((photoIndex) => onPhotoPress(step, photoIndex))}
        />
        {!!step.linkUrl && <StepLink linkUrl={step.linkUrl} onPress={onLinkPress && (() => onLinkPress(step))} />}
        <StepHashtags
          hashtags={step.hashtags}
          onHashtagPress={onHashtagPress && ((hashtag) => onHashtagPress(step, hashtag))}
        />
        {step.journey && (
          <StepJourneyLine journey={step.journey} onPress={onJourneyPress && (() => onJourneyPress(step))} />
        )}
      </View>

      <View style={styles.actions}>
        <StepReactionCounts
          step={step}
          onLikePress={onLikePress}
          onCommentPress={onCommentPress}
          likeButtonTestID={testIds.feed.likeButton(step.id)}
          commentButtonTestID={testIds.feed.commentButton(step.id)}
          isWithYouTextShown
        />
        {onRelatePress && <StepRelateButton stepId={step.id} onPress={() => onRelatePress(step)} />}
      </View>

      {step.inspiredBy && (
        <View style={styles.inspiredBy}>
          <StepInspiredBy
            inspiredBy={step.inspiredBy}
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
