/** The height of AppTabBar without the safe area */
const TAB_BAR_HEIGHT = 68

interface ToastSurroundings {
  isKeyboardVisible: boolean
  /** The keyboard's height when the toast appeared, 0 when it was closed */
  keyboardHeight: number
  safeAreaBottom: number
  gap: number
}

/** How far the toast stands from the bottom of the screen: above the tab bar, or above the open keyboard. */
export const getToastBottom = ({
  isKeyboardVisible,
  keyboardHeight,
  safeAreaBottom,
  gap,
}: ToastSurroundings): number => {
  const bottomWithoutKeyboard = TAB_BAR_HEIGHT + safeAreaBottom + gap

  if (!isKeyboardVisible) {
    return bottomWithoutKeyboard
  }

  return Math.max(bottomWithoutKeyboard, keyboardHeight + safeAreaBottom + gap)
}
