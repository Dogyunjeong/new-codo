import { useMemo } from 'react'
import { useWindowDimensions } from 'react-native'
import { MAX_TEXT_GROWTH } from '../constants/textGrowth'
import { Theme } from '../constants/theme'
import { limitTextGrowth } from './limitTextGrowth'
import { renewTextMeasurements } from './renewTextMeasurements'
import { useTheme } from './useTheme'

/**
 * Builds a component's styles from the current theme, with a limit to how much its text can grow.
 * Define `createStyles` outside the component, so the styles are rebuilt only when the theme or the
 * text size of the phone changes.
 */
export const useThemedStyles = <Styles extends object>(
  createStyles: (theme: Theme) => Styles,
  maxTextGrowth: number = MAX_TEXT_GROWTH,
): Styles => {
  const theme = useTheme()
  const { fontScale } = useWindowDimensions()

  return useMemo(
    () =>
      renewTextMeasurements(
        limitTextGrowth(createStyles(theme), { fontScale, maxTextGrowth }),
        fontScale,
      ),
    [createStyles, theme, fontScale, maxTextGrowth],
  )
}
