import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'

/** A person in a list, with a small button at the end of the row. */
export const createPersonRowStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    // One width for Follow, Following and Unblock, so the row does not move when the word changes.
    button: {
      minWidth: 88,
      paddingHorizontal: theme.spacing.sm,
    },
  })
