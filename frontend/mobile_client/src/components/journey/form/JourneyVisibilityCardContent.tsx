import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

interface JourneyVisibilityCardContentProps {
  /** A FontAwesome6 icon name */
  iconName: string
  name: string
  explanation: string
}

export const JourneyVisibilityCardContent: React.FC<JourneyVisibilityCardContentProps> = ({
  iconName,
  name,
  explanation,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <>
      <FontAwesome6
        name={iconName}
        size={20}
        color={theme.colors.primaryText}
        solid
        style={styles.icon}
      />
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.explanation}>{explanation}</Text>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    icon: {
      marginBottom: theme.spacing.sm,
    },
    name: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    explanation: {
      ...theme.typography.caption,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
