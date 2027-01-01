import { Platform } from 'react-native'

/** A little longer than the system's own animation for opening or closing a modal */
const IOS_MODAL_TRANSITION_MS = 600

/**
 * iOS ignores a request to open or close a modal while another one is still
 * moving, and then the screen stays stuck. React Native's Modal has `onDismiss`, but
 * BottomSheet doesn't pass it on and the journey form is a screen without it, so
 * every case waits the same fixed time. Android and the web don't need to wait.
 */
export const waitForIosModalTransition = async (): Promise<void> => {
  if (Platform.OS !== 'ios') {
    return
  }

  await new Promise((resolve) => setTimeout(resolve, IOS_MODAL_TRANSITION_MS))
}
