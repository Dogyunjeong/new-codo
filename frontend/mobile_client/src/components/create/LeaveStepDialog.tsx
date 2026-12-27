import React from 'react'
import { useTranslation } from 'react-i18next'
import { Modal, StyleSheet, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { ModalBackdrop } from '../common/ModalBackdrop'
import { createTestIds } from './createTestIds'

interface LeaveStepDialogProps {
  isVisible: boolean
  isKeepingDraft: boolean
  /** Photos that are still being added would be missing from the draft. */
  isAddingPhotos: boolean
  hasDraftFailed: boolean
  onKeepDraft: () => void
  onDiscard: () => void
  /** Must do nothing while the draft is being kept. */
  onKeepEditing: () => void
}

/** Like ConfirmDialog, but with a third way out. Render it inside the New Step modal. */
export const LeaveStepDialog: React.FC<LeaveStepDialogProps> = ({
  isVisible,
  isKeepingDraft,
  isAddingPhotos,
  hasDraftFailed,
  onKeepDraft,
  onDiscard,
  onKeepEditing,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const isReducedMotion = useReducedMotion()
  const draftFailedMessage = hasDraftFailed ? t('create.leave.draftFailed') : null

  useIosAnnouncement(draftFailedMessage)

  return (
    <Modal
      visible={isVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={isReducedMotion ? 'none' : 'fade'}
      onRequestClose={() => onKeepEditing()}
      accessibilityLabel={t('create.leave.title')}
    >
      <View style={styles.screen}>
        <View
          testID={createTestIds.leaveDialog}
          accessibilityViewIsModal
          onAccessibilityEscape={() => onKeepEditing()}
          style={styles.dialog}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {t('create.leave.title')}
          </Text>
          <Text style={styles.message}>{t('create.leave.message')}</Text>
          {draftFailedMessage && (
            <Text accessibilityRole="alert" aria-live="polite" style={styles.failure}>
              {draftFailedMessage}
            </Text>
          )}
          <View style={styles.buttons}>
            <Button
              testID={createTestIds.keepDraftButton}
              title={t('create.leave.keepDraft')}
              loading={isKeepingDraft || isAddingPhotos}
              onPress={onKeepDraft}
            />
            <Button
              testID={createTestIds.discardButton}
              title={t('create.leave.discard')}
              variant="outline"
              disabled={isKeepingDraft}
              onPress={onDiscard}
              textStyle={styles.discardTitle}
            />
            <Button
              testID={createTestIds.keepEditingButton}
              title={t('create.leave.keepEditing')}
              variant="ghost"
              disabled={isKeepingDraft}
              onPress={onKeepEditing}
            />
          </View>
        </View>
        <ModalBackdrop onPress={onKeepEditing} />
      </View>
    </Modal>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.xxxl,
    },
    dialog: {
      width: '100%',
      maxWidth: 400,
      padding: theme.spacing.xxl,
      borderRadius: theme.borderRadius.xxl,
      backgroundColor: theme.colors.background,
    },
    title: {
      ...theme.typography.screenHeader,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      marginTop: theme.spacing.sm,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
    failure: {
      ...theme.typography.body,
      marginTop: theme.spacing.md,
      textAlign: 'center',
      color: theme.colors.danger,
    },
    buttons: {
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xxl,
    },
    discardTitle: {
      color: theme.colors.danger,
    },
  })
