import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { FollowPerson } from '../../../hooks/profile/useFollowButton'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { BottomSheet, Button } from '../../common'
import { followTestIds } from './followTestIds'

interface UnfollowSheetProps {
  person: FollowPerson
  isVisible: boolean
  onConfirm: () => void
  onClose: () => void
}

const getFirstName = (displayName: string) => displayName.trim().split(/\s+/)[0]

export const UnfollowSheet: React.FC<UnfollowSheetProps> = ({
  person,
  isVisible,
  onConfirm,
  onClose,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <BottomSheet
      testID={followTestIds.unfollowSheet}
      isVisible={isVisible}
      onClose={onClose}
      title={t('profile.follow.unfollowSheet.title', { username: person.username })}
    >
      <View style={styles.content}>
        <Text style={styles.message}>
          {t('profile.follow.unfollowSheet.message', {
            firstName: getFirstName(person.displayName),
          })}
        </Text>
        <Button
          testID={followTestIds.confirmUnfollowButton}
          title={t('profile.follow.unfollowSheet.confirm')}
          size="large"
          fullWidth
          onPress={onConfirm}
        />
        <Button
          testID={followTestIds.cancelUnfollowButton}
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
      marginBottom: theme.spacing.md,
      color: theme.colors.secondaryText,
    },
  })
