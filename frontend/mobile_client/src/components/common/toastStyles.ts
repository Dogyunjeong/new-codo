import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'

/** What everything that looks like a toast has in common. */
export const createToastStyles = (theme: Theme) =>
  StyleSheet.create({
    position: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
    },
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 48,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.primary,
    },
    /** For a box in `position` */
    boxWidth: {
      width: '100%',
      maxWidth: 480,
    },
    message: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.onPrimary,
    },
  })
