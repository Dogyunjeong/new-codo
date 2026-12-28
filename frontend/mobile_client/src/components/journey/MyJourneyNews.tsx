import type { JourneyLineStep } from '@base/shared-types'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { StackedAvatars } from '../step-line'
import { getStepPerson } from './getStepPerson'

interface MyJourneyNewsProps {
  news: string
  likedBy: JourneyLineStep['likedBy']
  /** Lines the news up with the related person above it. */
  isBelowAnswer: boolean
}

/** Who is with the user on the last step. The label of the section has the same words. */
export const MyJourneyNews: React.FC<MyJourneyNewsProps> = ({ news, likedBy, isBelowAnswer }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View aria-hidden style={[styles.news, isBelowAnswer && styles.belowAnswer]}>
      <StackedAvatars people={likedBy.map(getStepPerson)} />
      <Text style={styles.text}>{news}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    news: {
      pointerEvents: 'none',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 24,
      marginTop: theme.spacing.md,
    },
    belowAnswer: {
      paddingLeft: 48,
    },
    text: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
  })
