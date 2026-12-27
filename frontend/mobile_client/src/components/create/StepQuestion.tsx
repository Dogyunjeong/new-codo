import React, { PropsWithChildren } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface StepQuestionProps extends PropsWithChildren {
  question: string
}

/** A question about the step, with the ways to answer it below. */
export const StepQuestion: React.FC<StepQuestionProps> = ({ question, children }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.section}>
      <Text style={styles.question}>{question}</Text>
      {children}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
    },
    question: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
