import type { ViewStyle } from 'react-native'
import type { Theme } from '../../constants/theme'

/** What the grey rows of the New Step form have in common. Each sets its own height and corners. */
export const createGreyRowStyle = (theme: Theme) =>
  ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
  }) satisfies ViewStyle
