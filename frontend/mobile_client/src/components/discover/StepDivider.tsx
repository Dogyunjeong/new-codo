import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export const StepDivider: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return <View style={styles.divider} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    divider: {
      height: 1,
      backgroundColor: theme.colors.border,
    },
  })
