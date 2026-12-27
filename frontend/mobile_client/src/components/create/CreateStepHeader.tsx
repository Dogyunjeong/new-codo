import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { IconButton } from '../common/IconButton'
import { createTestIds } from './createTestIds'

interface CreateStepHeaderProps {
  onClose: () => void
  onShare: () => void
  isShareEnabled: boolean
  isSharing: boolean
  isCloseDisabled: boolean
}

export const CreateStepHeader: React.FC<CreateStepHeaderProps> = ({
  onClose,
  onShare,
  isShareEnabled,
  isSharing,
  isCloseDisabled,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  useIosAnnouncement(isSharing ? t('create.sharing') : null)

  return (
    <View style={styles.header}>
      <IconButton
        testID={createTestIds.closeButton}
        iconName="xmark"
        accessibilityLabel={t('common.actions.close')}
        disabled={isCloseDisabled}
        onPress={onClose}
      />
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {t('create.screenTitle')}
      </Text>
      <View aria-live="polite" style={styles.shareSide}>
        <Button
          testID={createTestIds.shareButton}
          title={isSharing ? t('create.sharing') : t('create.share')}
          size="small"
          disabled={!isShareEnabled || isSharing}
          onPress={onShare}
          style={[styles.shareButton, isSharing && styles.sharingButton]}
        />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingLeft: theme.spacing.xs,
      paddingRight: theme.spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    title: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 18,
      lineHeight: 24,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    // Holds the button with "Sharing…" too, so the title stays in place when it changes.
    shareSide: {
      minWidth: 92,
      alignItems: 'flex-end',
    },
    shareButton: {
      minHeight: 36,
      paddingHorizontal: theme.spacing.lg,
    },
    sharingButton: {
      paddingHorizontal: theme.spacing.md,
    },
  })
