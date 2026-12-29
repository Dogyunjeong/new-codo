import type { NewStepPicker } from './newStepTypes'

export type MediaToolbarPlace = 'belowText' | 'aboveKeyboard'

interface MediaToolbarSurroundings {
  isKeyboardVisible: boolean
  openPicker: NewStepPicker | null
}

/**
 * The toolbar belongs below the text, but there a long text or the keyboard would hide it
 * while someone writes. A picker brings its own keyboard, which must not move the toolbar.
 */
export const getMediaToolbarPlace = ({
  isKeyboardVisible,
  openPicker,
}: MediaToolbarSurroundings): MediaToolbarPlace => {
  if (isKeyboardVisible && openPicker === null) {
    return 'aboveKeyboard'
  }

  return 'belowText'
}
