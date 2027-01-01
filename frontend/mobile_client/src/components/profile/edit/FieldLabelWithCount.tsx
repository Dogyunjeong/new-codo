import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

interface FieldLabelWithCountProps {
  label: string
  used: number
  max: number
  /** Read aloud instead of "3/5" */
  countLabel: string
}

/** A field's label with a counter at the end of its line. */
export const FieldLabelWithCount: React.FC<FieldLabelWithCountProps> = ({
  label,
  used,
  max,
  countLabel,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.line}>
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[styles.count, used > max && styles.countOverMax]}
        accessibilityLabel={countLabel}
      >
        {`${used}/${max}`}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    line: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.sm,
    },
    label: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
    count: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    countOverMax: {
      color: theme.colors.danger,
    },
  })
