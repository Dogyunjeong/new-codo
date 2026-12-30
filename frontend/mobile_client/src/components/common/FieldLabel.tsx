import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface FieldLabelProps {
  label: string
}

/** The name above a field or a group of options. */
export const FieldLabel: React.FC<FieldLabelProps> = ({ label }) => {
  const styles = useThemedStyles(createStyles)

  return <Text style={styles.label}>{label}</Text>
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    label: {
      ...theme.typography.button,
      marginBottom: theme.spacing.sm,
      color: theme.colors.primaryText,
    },
  })
