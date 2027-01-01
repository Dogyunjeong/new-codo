import React from 'react'
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface AuthHeadingProps {
  title: string
  lead: string
  /** Sets the `gap` between the title and the lead. */
  style: StyleProp<ViewStyle>
}

/** The large centered title of an auth screen without a header, and the line under it. */
export const AuthHeading: React.FC<AuthHeadingProps> = ({ title, lead, style }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={style}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.lead}>{lead}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    title: {
      fontFamily: fontFamilies.regular,
      fontSize: 28,
      lineHeight: 36,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    lead: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
