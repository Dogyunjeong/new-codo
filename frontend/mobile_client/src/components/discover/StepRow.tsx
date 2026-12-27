import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { formatRelativeTime } from '../cards/cardDates'
import { CardPressable } from '../cards/CardPressable'
import { Avatar } from '../common/Avatar'

export interface StepRowProps {
  step: StepDetails
  onPress: () => void
  testID?: string
}

/** A step in short: who shared it, when, and the start of its text. */
export const StepRow: React.FC<StepRowProps> = ({ step, onPress, testID }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author, journey } = step
  const sharedAt = formatRelativeTime(step.createdAt, t, i18n.language)
  const categoryAndTime = journey
    ? [t(`common.categories.${journey.category}`), sharedAt]
    : [sharedAt]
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
        <Avatar size="large" src={author.avatarUrl} name={author.displayName} />
        <View style={styles.authorTexts}>
          <Text style={styles.authorName} numberOfLines={1}>
            {author.displayName}
          </Text>
          <Text style={styles.categoryAndTime} numberOfLines={1}>
            {categoryAndTime.join(' • ')}
          </Text>
        </View>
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
    authorTexts: {
      flex: 1,
    },
    authorName: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    categoryAndTime: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
