import { useColorScheme } from 'react-native'
import { darkTheme, lightTheme, Theme } from '../constants/theme'

/** The theme that matches the system's light or dark setting. */
export const useTheme = (): Theme => {
  const colorScheme = useColorScheme()

  if (colorScheme === 'dark') {
    return darkTheme
  }

  return lightTheme
}
