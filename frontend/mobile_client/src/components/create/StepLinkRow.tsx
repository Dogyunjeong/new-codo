import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from '../common/IconButton'
import { ShortenedText } from '../common/ShortenedText'
import { createTestIds } from './createTestIds'

interface StepLinkRowProps {
  linkUrl: string
  onRemove: () => void
  isDisabled: boolean
}

export const StepLinkRow: React.FC<StepLinkRowProps> = ({ linkUrl, onRemove, isDisabled }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View testID={createTestIds.linkRow} style={styles.row}>
      <FontAwesome6 name="link" size={14} color={theme.colors.primaryText} solid />
      <ShortenedText style={styles.address} maxLines={1}>
        {linkUrl.replace(/^https?:\/\//, '')}
      </ShortenedText>
      <IconButton
        testID={createTestIds.removeLinkButton}
        iconName="xmark"
        accessibilityLabel={t('create.link.remove')}
        onPress={onRemove}
        disabled={isDisabled}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingLeft: theme.spacing.lg,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    address: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.primaryText,
    },
  })
