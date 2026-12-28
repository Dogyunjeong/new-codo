import type { StepDetails } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { formatLongDate } from './cardDates'
import { CardIconButton, ICON_BUTTON_SIDE_SPACE } from './CardIconButton'
import { StepActionsRow } from './StepActionsRow'
import { StepContent } from './StepContent'
import { getMainStepKind, getStepKindIcon, getStepKindLabelKey } from './stepKinds'
import { StepPhotos } from './StepPhotos'

interface StepTimelineCardProps {
  step: StepDetails
  /** Opens the step, from its text */
  onPress?: (step: StepDetails) => void
  onPhotoPress?: (step: StepDetails, photoIndex: number) => void
  onLikePress?: (step: StepDetails) => void
  onCommentPress?: (step: StepDetails) => void
  onSavePress?: (step: StepDetails) => void
  onSharePress?: (step: StepDetails) => void
  onMorePress?: (step: StepDetails) => void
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
          <Text style={styles.date}>{formatLongDate(step.happenedAt, i18n.language)}</Text>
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

      <StepActionsRow
        step={step}
        onLikePress={onLikePress}
        onCommentPress={onCommentPress}
        onSavePress={onSavePress}
        onSharePress={onSharePress}
      />
    </View>
  )
}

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
  })
