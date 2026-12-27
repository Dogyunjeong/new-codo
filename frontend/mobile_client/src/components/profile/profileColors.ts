import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'

/**
 * Red for danger TEXT. The theme's `danger` is too light to read as text, so
 * keep that one for icons and borders.
 */
const DANGER_TEXT_COLORS: Record<Theme['colorScheme'], string> = {
  light: '#B91C1C',
  dark: '#FCA5A5',
}

export const useDangerTextColor = (): string => DANGER_TEXT_COLORS[useTheme().colorScheme]
