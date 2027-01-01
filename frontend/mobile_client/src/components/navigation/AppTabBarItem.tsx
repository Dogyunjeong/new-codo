import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AppTab } from './appTabs'

interface AppTabBarItemProps {
  tab: AppTab
  isActive: boolean
  onPress: () => void
}

export const AppTabBarItem: React.FC<AppTabBarItemProps> = ({ tab, isActive, onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)
  const label = t(tab.labelKey)
  const color = isActive ? theme.colors.primaryText : theme.colors.secondaryText

  return (
    <Pressable
      style={styles.item}
      onPress={onPress}
      testID={tab.testID}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive }}
    >
      <FontAwesome6 name={tab.iconName} size={18} color={color} solid={tab.iconName !== 'user' || isActive} />
      <Text style={[styles.label, { color }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    item: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      // Only takes effect once larger text makes the bar higher.
      paddingVertical: theme.spacing.xs,
    },
    label: {
      ...theme.typography.caption,
      textAlign: 'center',
    },
  })
