import { MAX_TEXT_GROWTH } from '../constants/textGrowth'
import { useDrawnFontScale } from './useDrawnFontScale'

/** How many times larger text is than normal, for sizes that have to grow with it. */
export const useTextGrowth = (): number => {
  const fontScale = useDrawnFontScale()

  return Math.min(fontScale, MAX_TEXT_GROWTH)
}
