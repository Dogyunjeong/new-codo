export type MediaToolbarPlace = 'belowText' | 'aboveKeyboard'

interface MediaToolbarSurroundings {
  isKeyboardVisible: boolean
  isTextFocused: boolean
}

/**
 * The toolbar belongs below the text, but there a long text or the keyboard would hide it
 * while someone writes. A picker brings its own keyboard, which must not move the toolbar.
 */
export const getMediaToolbarPlace = ({
  isKeyboardVisible,
  isTextFocused,
}: MediaToolbarSurroundings): MediaToolbarPlace => {
  if (isKeyboardVisible && isTextFocused) {
    return 'aboveKeyboard'
  }

  return 'belowText'
}
