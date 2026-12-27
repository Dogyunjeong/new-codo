import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'

/** A loading, empty or error state in the middle of the free space. */
export const createCenteredStateStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xxxl,
      paddingVertical: 48,
    },
    texts: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      maxWidth: 360,
    },
    title: {
      ...theme.typography.sectionTitle,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
