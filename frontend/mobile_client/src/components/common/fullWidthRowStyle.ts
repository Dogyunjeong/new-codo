import type { ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'

/** A row as wide as the sheet or screen it is in, such as one thing to choose or a setting. */
export const createFullWidthRowStyle = (theme: Theme): ViewStyle => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing.md,
  minHeight: 56,
  paddingHorizontal: theme.spacing.lg,
  paddingVertical: theme.spacing.sm,
})
