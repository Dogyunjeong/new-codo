import { useMemo } from 'react'
import { Theme } from '../constants/theme'
import { useTheme } from './useTheme'

/**
 * Builds a component's styles from the current theme. Define `createStyles`
 * outside the component, so the styles are rebuilt only when the theme changes.
 */
export const useThemedStyles = <Styles>(createStyles: (theme: Theme) => Styles): Styles => {
  const theme = useTheme()

  return useMemo(() => createStyles(theme), [createStyles, theme])
}
