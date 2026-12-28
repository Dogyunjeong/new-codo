import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { IconButton } from '../common/IconButton'
import { createTestIds } from './createTestIds'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { Theme } from '../../constants/theme'

interface CreateStepHeaderProps {
  stepTexts: Pick<
    NewStepOpeningController['stepTexts'],
    'screenTitle' | 'shareLabel' | 'sharingLabel'
  >
  onClose: () => void
  onShare: () => void
  isShareEnabled: boolean
  isSharing: boolean
  isCloseDisabled: boolean
}

export const CreateStepHeader: React.FC<CreateStepHeaderProps> = ({
  stepTexts,
  onClose,
  onShare,
  isShareEnabled,
  isSharing,
  isCloseDisabled,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { screenTitle, shareLabel, sharingLabel } = stepTexts

  useIosAnnouncement(isSharing ? sharingLabel : null)

  return (
    <View style={styles.header}>
      <View style={styles.closeSide}>
        <IconButton
          testID={createTestIds.closeButton}
          iconName="xmark"
          accessibilityLabel={t('common.actions.close')}
          disabled={isCloseDisabled}
          onPress={onClose}
        />
      </View>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {screenTitle}
      </Text>
      <View aria-live="polite" style={styles.shareSide}>
        <Button
          testID={createTestIds.shareButton}
          title={isSharing ? sharingLabel : shareLabel}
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
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    closeSide: {
      width: 96,
      alignItems: 'flex-start',
      paddingLeft: theme.spacing.xs,
    },
    title: {
      ...theme.typography.question,
      flex: 1,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    shareSide: {
      minWidth: 96,
      alignItems: 'flex-end',
      paddingRight: theme.spacing.md,
    },
    shareButton: {
      minHeight: 36,
      paddingHorizontal: theme.spacing.lg,
    },
    /** The longer word has to fit into the same width, or the title moves. */
    sharingButton: {
      paddingHorizontal: theme.spacing.sm,
    },
  })
