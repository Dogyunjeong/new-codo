import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

/** The grey band between two parts of a profile. */
export const SectionBand: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return <View style={styles.band} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    band: {
      height: 12,
      backgroundColor: theme.colors.surfaceMuted,
    },
  })
