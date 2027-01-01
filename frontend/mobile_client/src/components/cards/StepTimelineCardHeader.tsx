import type { StepDetails } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PrivateStepMark } from '../step-visibility/PrivateStepMark'
import { formatLongDate } from './cardDates'
import { CardIconButton, ICON_BUTTON_SIDE_SPACE } from './CardIconButton'
import { isStepSeenOnlyByAuthor } from './isStepSeenOnlyByAuthor'
import { getMainStepKind, getStepKindIcon, getStepKindLabelKey } from './stepKinds'
import { StepSourceMark } from './StepSourceMark'

interface StepTimelineCardHeaderProps {
  step: StepDetails
  onMorePress: (step: StepDetails) => void
}

/** "Breakthrough" and the day it happened, in place of the author */
export const StepTimelineCardHeader: React.FC<StepTimelineCardHeaderProps> = ({
  step,
  onMorePress,
}) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const stepKind = getMainStepKind(step)

  return (
    <View style={styles.header}>
      <View style={styles.kindIcon}>
        <FontAwesome6 name={getStepKindIcon(stepKind)} size={14} color={theme.colors.onPrimary} solid />
      </View>
      <View style={styles.kindAndDate}>
        <Text style={styles.kind}>{t(getStepKindLabelKey(stepKind))}</Text>
        <View style={styles.dateAndMarks}>
          <Text style={styles.date}>{formatLongDate(step.happenedAt, i18n.language)}</Text>
          {isStepSeenOnlyByAuthor(step) && <PrivateStepMark />}
          <StepSourceMark source={step.source} />
        </View>
      </View>
      <CardIconButton
        style={styles.moreButton}
        iconName="ellipsis-vertical"
        onPress={() => onMorePress(step)}
        accessibilityLabel={t('common.cards.moreOptions')}
        testID={testIds.timeline.moreButton(step.id)}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.xxxl,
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
    dateAndMarks: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.sm,
    },
    date: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    moreButton: {
      marginRight: -ICON_BUTTON_SIDE_SPACE,
    },
  })
