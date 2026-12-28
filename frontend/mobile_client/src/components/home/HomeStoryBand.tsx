import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

/** Keeps the line of one journey apart from the next */
export const HomeStoryBand: React.FC = () => {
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
