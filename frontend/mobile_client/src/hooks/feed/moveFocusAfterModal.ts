import { AccessibilityInfo, findNodeHandle, Platform, View } from 'react-native'

export interface FocusTarget {
  /** Finds the control in the browser */
  testID: string
  /** What a phone's screen reader goes to: the control, or the part of the screen it is in */
  getView: () => View | null
}

const CHECK_INTERVAL_MS = 50
/** Longer than any fade. After that the focus stays where the person put it. */
const MAX_CHECKS = 40
const PHONE_MODAL_FADE_MS = 500

const moveFocusInBrowser = (targets: FocusTarget[], checksLeft = MAX_CHECKS): void => {
  if (checksLeft === 0) {
    return
  }

  // A modal takes the focus back for as long as it is there, also while it fades out.
  if (document.querySelector('[aria-modal="true"]')) {
    setTimeout(() => moveFocusInBrowser(targets, checksLeft - 1), CHECK_INTERVAL_MS)
    return
  }

  const elements = targets.map(({ testID }) =>
    document.querySelector<HTMLElement>(`[data-testid="${testID}"]`),
  )
  elements.find((element) => element !== null)?.focus()
}

const moveFocusOnPhone = (targets: FocusTarget[]): void => {
  setTimeout(() => {
    const view = targets.map(({ getView }) => getView()).find((targetView) => targetView !== null)
    const viewHandle = view && findNodeHandle(view)

    if (viewHandle) {
      AccessibilityInfo.setAccessibilityFocus(viewHandle)
    }
  }, PHONE_MODAL_FADE_MS)
}

/**
 * Moves the focus to the first target that is on the screen, once the closing
 * modal is gone. For when the control that opened the modal is gone too.
 */
export const moveFocusAfterModal = (targets: FocusTarget[]): void => {
  // Browsers have a keyboard focus on elements; phones only have the screen reader's own.
  if (Platform.OS === 'web') {
    moveFocusInBrowser(targets)
    return
  }

  moveFocusOnPhone(targets)
}
