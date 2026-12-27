import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'

export const MY_JOURNEY_COVER_HEIGHT = 160

/** The frame shared by a journey's card and its skeleton. */
export const createMyJourneyCardStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    body: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
    },
  })
