import { DarkTheme, DefaultTheme } from '@react-navigation/native'
import { Theme } from '../../constants/theme'

/** The app's colors for the parts that React Navigation draws itself. */
export const createNavigationTheme = (theme: Theme) => {
  const baseTheme = theme.colorScheme === 'dark' ? DarkTheme : DefaultTheme

  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.background,
      text: theme.colors.primaryText,
      border: theme.colors.border,
    },
  }
}
