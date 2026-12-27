import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardPressable } from '../../cards/CardPressable'
import { formatCount } from './formatCount'

interface ProfileStatProps {
  name: string
  total: number
  /** Without it the number is plain text. */
  onPress?: () => void
  testID: string
}

export const ProfileStat: React.FC<ProfileStatProps> = ({ name, total, onPress, testID }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const formattedTotal = formatCount(total, t, i18n.language)

  return (
    <CardPressable
      style={styles.stat}
      onPress={onPress}
      accessibilityLabel={t('profile.view.stats.label', { name, total: formattedTotal })}
      testID={testID}
    >
      <Text style={styles.total}>{formattedTotal}</Text>
      <Text style={styles.name}>{name}</Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stat: {
      minWidth: 44,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    total: {
      ...theme.typography.sectionTitle,
      color: theme.colors.primaryText,
    },
    name: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
