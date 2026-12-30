import type { ViewStyle } from 'react-native'
import type { Theme } from '../../constants/theme'

export const EXPLORE_JOURNEY_COVER_HEIGHT = 144

/** Shared by ExploreJourneyCard and its skeleton. */
export const createExploreJourneyCardStyle = (theme: Theme) =>
  ({
    width: 240,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  }) satisfies ViewStyle
