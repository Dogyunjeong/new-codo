import React from 'react'
import { useTranslation } from 'react-i18next'
import { Linking, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import type { StepPhotoNotice } from '../../hooks/create/useStepPhotos'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { createTestIds } from './createTestIds'

interface StepPhotoNoticeBoxProps {
  notice: StepPhotoNotice
  isDisabled: boolean
}

export const StepPhotoNoticeBox: React.FC<StepPhotoNoticeBoxProps> = ({ notice, isDisabled }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  useIosAnnouncement(notice.message)

  return (
    <View testID={createTestIds.photoNotice} style={styles.box}>
      <Text accessibilityRole="alert" aria-live="polite" style={styles.message}>
        {notice.message}
      </Text>
      {notice.canOpenSettings && (
        <Button
          title={t('create.photos.openSettings')}
          variant="outline"
          disabled={isDisabled}
          onPress={() => Linking.openSettings()}
          style={styles.settingsButton}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    box: {
      gap: theme.spacing.md,
      padding: theme.spacing.md,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    message: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    settingsButton: {
      alignSelf: 'flex-start',
    },
  })
