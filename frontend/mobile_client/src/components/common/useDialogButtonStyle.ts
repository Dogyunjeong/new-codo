import type { FlexStyle } from 'react-native'
import { useTextGrowth } from '../../hooks/useTextGrowth'

/** At the normal text size */
const MIN_BUTTON_WIDTH = 110

/** Two buttons share one line of a dialog, until larger text leaves no room for both. */
export const useDialogButtonStyle = (): FlexStyle => ({
  flexGrow: 1,
  flexBasis: MIN_BUTTON_WIDTH * useTextGrowth(),
})
