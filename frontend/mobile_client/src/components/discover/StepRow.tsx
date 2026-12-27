import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { getCategoryAndTime } from '../cards/getCategoryAndTime'
import { AvatarWithName } from '../people/AvatarWithName'

interface StepRowProps {
  step: StepDetails
  onPress: () => void
  testID?: string
}

/** A step in short: who shared it, when, and the start of its text. */
export const StepRow: React.FC<StepRowProps> = ({ step, onPress, testID }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author } = step
  const categoryAndTime = getCategoryAndTime(step, t, i18n.language)
  const text = step.content.trim() || t('discover.photoStep')

  return (
    <CardPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={[author.displayName, ...categoryAndTime, text].join(', ')}
      accessibilityHint={t('common.cards.openStepHint')}
      style={styles.row}
    >
      <View style={styles.author}>
        <AvatarWithName
          name={author.displayName}
          detail={categoryAndTime.join(' • ')}
          avatarUrl={author.avatarUrl}
        />
      </View>
      <Text style={styles.text} numberOfLines={2}>
        {text}
      </Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
    },
    author: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
