import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { createFullWidthRowStyle } from '../../common/fullWidthRowStyle'

export const createSettingsRowStyles = (theme: Theme) =>
  StyleSheet.create({
    row: createFullWidthRowStyle(theme),
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
    texts: {
      flex: 1,
    },
    label: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    destructiveLabel: {
      color: theme.colors.danger,
    },
    description: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    value: {
      ...theme.typography.body,
      flexShrink: 1,
      marginLeft: 'auto',
      color: theme.colors.secondaryText,
    },
  })
