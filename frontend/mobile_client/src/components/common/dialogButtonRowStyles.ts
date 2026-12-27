import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'

/** Two buttons side by side at the bottom of a dialog. */
export const createDialogButtonRowStyles = (theme: Theme) =>
  StyleSheet.create({
    // Long labels move the second button to its own line.
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      marginTop: theme.spacing.xxl,
    },
    button: {
      flexGrow: 1,
      flexBasis: 110,
    },
  })
