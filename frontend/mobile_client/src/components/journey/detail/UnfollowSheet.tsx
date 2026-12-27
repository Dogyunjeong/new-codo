import type { UserProfile } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { BottomSheet } from '../../common/BottomSheet'
import { Button } from '../../common/Button'
import { getFirstName } from './getFirstName'

interface UnfollowSheetProps {
  isVisible: boolean
  person: UserProfile
  onUnfollow: () => void
  onClose: () => void
}

export const UnfollowSheet: React.FC<UnfollowSheetProps> = ({
  isVisible,
  person,
  onUnfollow,
  onClose,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <BottomSheet
      isVisible={isVisible}
      title={t('journey.detail.unfollow.title', { username: person.username })}
      onClose={onClose}
    >
      <View style={styles.content}>
        <Text style={styles.message}>
          {t('journey.detail.unfollow.message', { name: getFirstName(person.displayName) })}
        </Text>
        <Button
          testID={testIds.common.confirmButton}
          title={t('journey.detail.unfollow.confirm')}
          size="large"
          fullWidth
          onPress={onUnfollow}
        />
        <Button
          testID={testIds.common.cancelButton}
          title={t('common.actions.cancel')}
          variant="ghost"
          size="large"
          fullWidth
          onPress={onClose}
        />
      </View>
    </BottomSheet>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
    },
    message: {
      ...theme.typography.body,
      marginBottom: theme.spacing.sm,
      color: theme.colors.secondaryText,
    },
  })
