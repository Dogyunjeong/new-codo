import { useWindowDimensions } from 'react-native'
import { MAX_TEXT_GROWTH } from '../constants/textGrowth'

/** How many times larger text is than normal, for sizes that have to grow with it. */
export const useTextGrowth = (): number => {
  const { fontScale } = useWindowDimensions()

  return Math.min(fontScale, MAX_TEXT_GROWTH)
}
