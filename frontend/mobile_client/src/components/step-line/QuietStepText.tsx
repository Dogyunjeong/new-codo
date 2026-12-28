import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PrivateStepMark } from '../step-visibility'

interface QuietStepTextProps {
  text: string
  maxLines: number
  isPrivate: boolean
}

/** The grey words of a step before or after the one that is read, with a lock when it is private. */
export const QuietStepText: React.FC<QuietStepTextProps> = ({ text, maxLines, isPrivate }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <Text style={styles.text} numberOfLines={maxLines}>
        {text}
      </Text>
      {isPrivate && (
        <View style={styles.mark}>
          <PrivateStepMark isIconOnly />
        </View>
      )}
    </View>
  )
}

const FIRST_LINE_HEIGHT = 20

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    text: {
      ...theme.typography.body,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
    mark: {
      height: FIRST_LINE_HEIGHT,
      justifyContent: 'center',
    },
  })
