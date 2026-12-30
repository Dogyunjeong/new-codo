import type { ViewStyle } from 'react-native'
import type { Theme } from '../../constants/theme'

/** The pill around a search field. */
export const createSearchFieldStyle = (theme: Theme) =>
  ({
    minHeight: 44,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.background,
  }) satisfies ViewStyle
