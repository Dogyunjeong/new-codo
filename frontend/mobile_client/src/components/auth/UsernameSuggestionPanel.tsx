import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { authTestIds } from './authTestIds'
import { SuggestedUsername } from './SuggestedUsername'
import { UsernameSuggestionSkeleton } from './UsernameSuggestionSkeleton'

interface UsernameSuggestionPanelProps {
  /** Undefined until the first suggestion is made */
  suggestedUsername: string | undefined
  disabled: boolean
  onShufflePress: () => void
  onTypeMyOwnPress: () => void
}

export const UsernameSuggestionPanel: React.FC<UsernameSuggestionPanelProps> = ({
  suggestedUsername,
  disabled,
  onShufflePress,
  onTypeMyOwnPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <>
      <View style={styles.box}>
        {suggestedUsername && <SuggestedUsername username={suggestedUsername} />}
        {!suggestedUsername && <UsernameSuggestionSkeleton />}
      </View>
      <View style={styles.buttons}>
        <Button
          testID={authTestIds.shuffleUsernameButton}
          title={t('auth.chooseUsername.shuffle')}
          iconName="shuffle"
          variant="outline"
          disabled={disabled}
          onPress={onShufflePress}
          style={styles.button}
        />
        <Button
          testID={authTestIds.typeOwnUsernameButton}
          title={t('auth.chooseUsername.typeMyOwn')}
          iconName="pen"
          variant="outline"
          disabled={disabled}
          onPress={onTypeMyOwnPress}
          style={styles.button}
        />
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    box: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xxl,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    buttons: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    button: {
      flex: 1,
      paddingHorizontal: theme.spacing.sm,
    },
  })
