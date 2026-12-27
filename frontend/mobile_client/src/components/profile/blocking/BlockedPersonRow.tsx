import type { UserSummary } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useFocusAfterBlockDialog } from '../../../hooks/profile/useFocusAfterBlockDialog'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Avatar, Button } from '../../common'
import { getPersonName } from '../../feed/personNames'
import { blockingTestIds } from './blockingTestIds'

interface BlockedPersonRowProps {
  person: UserSummary
  /** The row next to this one was just unblocked. */
  takesFocus: boolean
  onUnblockPress: (person: UserSummary) => void
}

/** Doesn't lead to the profile, because there is nothing to see on it. */
export const BlockedPersonRow: React.FC<BlockedPersonRowProps> = ({
  person,
  takesFocus,
  onUnblockPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const rowRef = useFocusAfterBlockDialog(takesFocus)
  const { userId, username, avatarUrl } = person
  const name = getPersonName(person)

  return (
    <View
      ref={rowRef}
      tabIndex={-1}
      style={styles.row}
      testID={blockingTestIds.personRow(userId)}
    >
      <Avatar src={avatarUrl} name={name} />
      <View style={styles.names}>
        <Text style={styles.displayName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.username} numberOfLines={1}>
          {t('profile.view.username', { username })}
        </Text>
      </View>
      <Button
        title={t('profile.blocking.unblock')}
        accessibilityLabel={t('profile.blocking.unblockLabel', { name })}
        variant="outline"
        size="small"
        onPress={() => onUnblockPress(person)}
        style={styles.button}
        testID={blockingTestIds.unblockButton(userId)}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    names: {
      flex: 1,
    },
    displayName: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    username: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    button: {
      minWidth: 88,
      paddingHorizontal: theme.spacing.sm,
    },
  })
