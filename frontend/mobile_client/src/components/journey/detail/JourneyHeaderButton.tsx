import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { IconButton } from '../../common/IconButton'

interface JourneyHeaderButtonProps {
  iconName: 'ellipsis-vertical' | 'share-nodes'
  accessibilityLabel: string
  onPress: () => void
  testID: string
}

/** The icon on the right of the header, as far from the edge as the back button. */
export const JourneyHeaderButton: React.FC<JourneyHeaderButtonProps> = (buttonProps) => {
  const styles = useThemedStyles(createStyles)

  return <IconButton {...buttonProps} style={styles.button} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Takes back the space that ScreenHeader keeps for buttons with a text.
    button: {
      marginRight: -theme.spacing.md,
    },
  })
