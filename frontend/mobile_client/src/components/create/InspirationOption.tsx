import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { formatRelativeTime } from '../cards/cardDates'
import { Avatar } from '../common/Avatar'
import { SheetRow } from '../common/SheetRow'
import { createTestIds } from './createTestIds'

interface InspirationOptionProps {
  step: StepDetails
  onSelect: (step: StepDetails) => void
}

/** One step in the sheet: who wrote it, about what, when, and how it starts. */
export const InspirationOption: React.FC<InspirationOptionProps> = ({ step, onSelect }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const category = step.journey ? t(`common.categories.${step.journey.category}`) : ''
  const details = [category, formatRelativeTime(step.createdAt, t, i18n.language)]
    .filter(Boolean)
    .join(' • ')

  return (
    <SheetRow
      pressedLook="faded"
      testID={createTestIds.inspirationOption(step.id)}
      onPress={() => onSelect(step)}
      accessibilityRole="button"
      accessibilityLabel={[step.author.displayName, details, step.content].filter(Boolean).join('. ')}
      style={styles.row}
    >
      <Avatar size="medium" src={step.author.avatarUrl} name={step.author.displayName} />
      <View style={styles.texts}>
        <Text style={styles.author} numberOfLines={1}>
          {step.author.displayName}
        </Text>
        <Text style={styles.details}>{details}</Text>
        {/* A step can be photos only. */}
        {step.content !== '' && (
          <Text style={styles.content} numberOfLines={2}>
            {step.content}
          </Text>
        )}
      </View>
    </SheetRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      alignItems: 'flex-start',
    },
    texts: {
      flex: 1,
      minWidth: 0,
    },
    author: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    details: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    content: {
      ...theme.typography.body,
      marginTop: theme.spacing.xs,
      color: theme.colors.primaryText,
    },
  })
