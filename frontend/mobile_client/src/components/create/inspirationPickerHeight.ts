/** The sheet is 720 high, and its title row takes 52 of that. */
const PICKER_HEIGHT = 720 - 52
const MAX_SCREEN_SHARE = 0.75
/** The open keyboard leaves the sheet about this much, so "No steps found" stays above it. */
const MAX_SCREEN_SHARE_ABOVE_KEYBOARD = 0.45

interface PickerSurroundings {
  screenHeight: number
  isKeyboardVisible: boolean
}

export const getInspirationPickerMinHeight = ({
  screenHeight,
  isKeyboardVisible,
}: PickerSurroundings): number => {
  if (isKeyboardVisible) {
    return Math.min(PICKER_HEIGHT, screenHeight * MAX_SCREEN_SHARE_ABOVE_KEYBOARD)
  }

  return Math.min(PICKER_HEIGHT, screenHeight * MAX_SCREEN_SHARE)
}
