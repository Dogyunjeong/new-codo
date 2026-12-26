import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { formatLongDate } from './cardDates'
import { CardIconButton } from './CardIconButton'
import { StepCardData } from './cardTypes'
import { StepContent } from './StepContent'
import { getMainStepKind, getStepKindIcon, getStepKindLabelKey } from './stepKinds'
import { StepPhotos } from './StepPhotos'
import { StepReactionCounts } from './StepReactionCounts'

export interface StepTimelineCardProps {
  step: StepCardData
  /** Opens the step, from its text */
  onPress?: (step: StepCardData) => void
  onPhotoPress?: (step: StepCardData, photoIndex: number) => void
  onLikePress?: (step: StepCardData) => void
  onCommentPress?: (step: StepCardData) => void
  onSavePress?: (step: StepCardData) => void
  onSharePress?: (step: StepCardData) => void
  onMorePress?: (step: StepCardData) => void
}

/** A step in a profile's or a journey's timeline, where the author is already known. */
export const StepTimelineCard: React.FC<StepTimelineCardProps> = ({
  step,
  onPress,
  onPhotoPress,
  onLikePress,
  onCommentPress,
  onSavePress,
  onSharePress,
  onMorePress,
}) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const stepKind = getMainStepKind(step)

  return (
    <View style={styles.card} testID={testIds.timeline.stepCard(step.id)}>
      <View style={styles.header}>
        <View style={styles.kindIcon}>
          <FontAwesome6 name={getStepKindIcon(stepKind)} size={14} color={theme.colors.onPrimary} solid />
        </View>
        <View style={styles.kindAndDate}>
          <Text style={styles.kind}>{t(getStepKindLabelKey(stepKind))}</Text>
          <Text style={styles.date}>{formatLongDate(step.createdAt, i18n.language)}</Text>
        </View>
        {onMorePress && (
          <CardIconButton
            style={styles.lastIconButton}
            iconName="ellipsis-vertical"
            onPress={() => onMorePress(step)}
            accessibilityLabel={t('common.cards.moreOptions')}
            testID={testIds.timeline.moreButton(step.id)}
          />
        )}
      </View>

      <StepContent content={step.content} onPress={onPress && (() => onPress(step))} />
      <StepPhotos
        photoUrls={step.photoUrls}
        onPhotoPress={onPhotoPress && ((photoIndex) => onPhotoPress(step, photoIndex))}
      />

      <View style={styles.actions}>
        <StepReactionCounts
          step={step}
          onLikePress={onLikePress}
          onCommentPress={onCommentPress}
          likeButtonTestID={testIds.timeline.likeButton(step.id)}
          commentButtonTestID={testIds.timeline.commentButton(step.id)}
        />
        <View style={styles.saveAndShare}>
          {onSavePress && (
            <CardIconButton
              iconName="bookmark"
              isIconFilled={step.isSavedByMe}
              onPress={() => onSavePress(step)}
              accessibilityLabel={t('common.cards.save')}
              isSelected={step.isSavedByMe}
              testID={testIds.timeline.saveButton(step.id)}
            />
          )}
          {onSharePress && (
            <CardIconButton
              iconName="share-nodes"
              onPress={() => onSharePress(step)}
              accessibilityLabel={t('common.cards.share')}
              testID={testIds.timeline.shareButton(step.id)}
            />
          )}
        </View>
      </View>
    </View>
  )
}

/** Lines a 16px icon up with the card's edge while its press area stays 44px wide. */
const ICON_BUTTON_SIDE_SPACE = (44 - 16) / 2

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    kindIcon: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.primary,
    },
    kindAndDate: {
      flex: 1,
    },
    kind: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    date: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    lastIconButton: {
      marginRight: -ICON_BUTTON_SIDE_SPACE,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      // The 44px press areas already leave space above the icons.
      marginTop: -theme.spacing.md,
    },
    saveAndShare: {
      flexDirection: 'row',
      marginRight: -ICON_BUTTON_SIDE_SPACE,
    },
  })
