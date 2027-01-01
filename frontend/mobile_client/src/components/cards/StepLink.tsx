import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ShortenedText } from '../common/ShortenedText'
import { getCardColors } from './cardColors'
import { CardPressable } from './CardPressable'
import { getLinkHostName } from './getLinkHostName'

interface StepLinkProps {
  linkUrl: string
  onPress?: () => void
}

export const StepLink: React.FC<StepLinkProps> = ({ linkUrl, onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const hostName = getLinkHostName(linkUrl)

  return (
    <CardPressable
      style={styles.link}
      onPress={onPress}
      accessibilityLabel={t('common.cards.link', { hostName })}
    >
      <FontAwesome6 name="link" size={14} color={theme.colors.secondaryText} solid />
      <ShortenedText style={styles.hostName} maxLines={1}>
        {hostName}
      </ShortenedText>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    link: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: getCardColors(theme).inset,
    },
    hostName: {
      ...theme.typography.body,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
  })
