import type { ViewStyle } from 'react-native'
import type { Theme } from '../../constants/theme'

/** Shared by JourneyRow and its skeleton, so nothing moves when the journeys arrive. */
export const createJourneyRowStyle = (theme: Theme) =>
  ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 80,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  }) satisfies ViewStyle

/** Shared by StepRow and its skeleton. */
export const createStepRowStyle = (theme: Theme) =>
  ({
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
  }) satisfies ViewStyle
