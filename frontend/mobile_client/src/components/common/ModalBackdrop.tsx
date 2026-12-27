import React from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface ModalBackdropProps {
  onPress: () => void
}

/**
 * Dims the screen behind a dialog or sheet. Keyboards and screen readers skip
 * it, because the dialog's own buttons do the same. Render it after the dialog:
 * the browser gives the first focus to the first element.
 */
export const ModalBackdrop: React.FC<ModalBackdropProps> = ({ onPress }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Pressable
      testID={testIds.common.modalOverlay}
      onPress={() => onPress()}
      accessible={false}
      aria-hidden
      focusable={false}
      tabIndex={-1}
      style={styles.backdrop}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      zIndex: -1,
      backgroundColor: theme.colors.scrim,
    },
  })
