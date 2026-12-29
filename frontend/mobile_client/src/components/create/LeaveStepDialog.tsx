import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { DialogFrame } from '../common/DialogFrame'
import { useDialogButtonStyle } from '../common/useDialogButtonStyle'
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
  const otherButtonStyle = useDialogButtonStyle()
  const draftFailedMessage = hasDraftFailed ? t('create.leave.draftFailed') : null

  useIosAnnouncement(draftFailedMessage)

  return (
    <DialogFrame
      isVisible={isVisible}
      title={t('create.leave.title')}
      message={t('create.leave.message')}
      onDismiss={onKeepEditing}
      testID={createTestIds.leaveDialog}
    >
      {draftFailedMessage && (
        <Text accessibilityRole="alert" aria-live="polite" style={styles.failure}>
          {draftFailedMessage}
        </Text>
      )}
      <View style={styles.buttons}>
        <Button
          testID={createTestIds.keepDraftButton}
          title={t('create.leave.keepDraft')}
          size="large"
          loading={isKeepingDraft || isAddingPhotos}
          onPress={onKeepDraft}
        />
        <View style={styles.otherButtons}>
          <Button
            testID={createTestIds.discardButton}
            title={t('create.leave.discard')}
            variant="ghost"
            disabled={isKeepingDraft}
            onPress={onDiscard}
            style={otherButtonStyle}
            textStyle={styles.discardTitle}
          />
          <Button
            testID={createTestIds.keepEditingButton}
            title={t('create.leave.keepEditing')}
            variant="ghost"
            disabled={isKeepingDraft}
            onPress={onKeepEditing}
            style={otherButtonStyle}
          />
        </View>
      </View>
    </DialogFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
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
    otherButtons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    discardTitle: {
      color: theme.colors.danger,
    },
  })
