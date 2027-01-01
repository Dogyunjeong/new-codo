import type { FlexStyle } from 'react-native'
import { useTextGrowth } from './useTextGrowth'

/**
 * For the text in a row with `flexWrap: 'wrap'`, such as a name beside a badge: the text fills the
 * row, and what stands beside it moves to the next line once less than the minimum width is left.
 *
 * It must not shrink: React Native ignores the basis of the only child that can grow and shrink,
 * and would then break the words instead of the row.
 */
export const useTextBesideOthersStyle = (minWidthAtNormalSize: number): FlexStyle => ({
  flexGrow: 1,
  flexShrink: 0,
  flexBasis: minWidthAtNormalSize * useTextGrowth(),
  maxWidth: '100%',
})
