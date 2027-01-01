import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { FollowPerson } from '../../../hooks/profile/useFollowButton'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { BottomSheet } from '../../common/BottomSheet'
import { Button } from '../../common/Button'
import { getFirstName } from '../../people/personNames'
import { followTestIds } from './followTestIds'

interface UnfollowSheetProps {
  person: FollowPerson
  isVisible: boolean
  onConfirm: () => void
  onClose: () => void
  spaceBelowMessage?: 'sm' | 'md'
  testID?: string
  confirmButtonTestID?: string
  cancelButtonTestID?: string
}

export const UnfollowSheet: React.FC<UnfollowSheetProps> = ({
  person,
  isVisible,
  onConfirm,
  onClose,
  spaceBelowMessage = 'md',
  testID = followTestIds.unfollowSheet,
  confirmButtonTestID = followTestIds.confirmUnfollowButton,
  cancelButtonTestID = followTestIds.cancelUnfollowButton,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <BottomSheet
      testID={testID}
      isVisible={isVisible}
      onClose={onClose}
      title={t('profile.follow.unfollowSheet.title', { username: person.username })}
    >
      <View style={styles.content}>
        <Text style={[styles.message, { marginBottom: theme.spacing[spaceBelowMessage] }]}>
          {t('profile.follow.unfollowSheet.message', { firstName: getFirstName(person) })}
        </Text>
        <Button
          testID={confirmButtonTestID}
          title={t('profile.follow.unfollowSheet.confirm')}
          size="large"
          fullWidth
          onPress={onConfirm}
        />
        <Button
          testID={cancelButtonTestID}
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
      color: theme.colors.secondaryText,
    },
  })
