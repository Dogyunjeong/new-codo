import React from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaView, SafeAreaViewProps } from 'react-native-safe-area-context'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

type ScreenFrameProps = Pick<SafeAreaViewProps, 'edges' | 'testID' | 'children'>

/**
 * Fills the screen with the page color and keeps clear of notches and system bars,
 * on every side unless `edges` names fewer.
 */
export const ScreenFrame: React.FC<ScreenFrameProps> = (safeAreaProps) => {
  const styles = useThemedStyles(createStyles)

  return <SafeAreaView {...safeAreaProps} style={styles.screen} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
