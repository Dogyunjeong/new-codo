import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PrivateStepMark } from '../step-visibility'

interface StepMetaLineProps {
  /** Stands out at the start, such as the date of a step in a journey */
  title?: string
  parts: string[]
  isPrivate?: boolean
  /** Kept free at the end, for a button that stands over it */
  trailingSpace?: number
}

/** "4h ago • Up Moment • Milestone • Only you" */
export const StepMetaLine: React.FC<StepMetaLineProps> = ({
  title,
  parts,
  isPrivate = false,
  trailingSpace,
}) => {
  const styles = useThemedStyles(createStyles)
  const hasText = title !== undefined || parts.length > 0

  return (
    <View style={[styles.line, trailingSpace !== undefined && { paddingRight: trailingSpace }]}>
      {title !== undefined && <Text style={styles.title}>{title}</Text>}
      {title !== undefined && parts.length > 0 && <Text style={styles.part}>•</Text>}
      {parts.length > 0 && <Text style={styles.part}>{parts.join(' • ')}</Text>}
      {hasText && isPrivate && <Text style={styles.part}>•</Text>}
      {isPrivate && <PrivateStepMark />}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    line: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
    part: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
  })
