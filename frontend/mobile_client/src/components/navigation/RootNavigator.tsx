import { Stack } from 'expo-router'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useAuth } from '../../contexts/AuthContext'
import { useUndoUnfinishedStepSharing } from '../../hooks/journey/step-privacy/useUndoUnfinishedStepSharing'
import { useIsSessionRestored } from '../../hooks/useIsSessionRestored'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AddNewStepModal } from '../../screens/AddNewStepModal'
import { LoadingState } from '../common/LoadingState'

/** Which screens can be opened now: those of a signed-in person, or the ones for signing in. */
export const RootNavigator: React.FC = () => {
  const styles = useThemedStyles(createStyles)
  const { isAuthenticated, isDeletionUnfinished } = useAuth()
  const isSessionRestored = useIsSessionRestored()
  useUndoUnfinishedStepSharing(isAuthenticated)

  if (!isSessionRestored) {
    return (
      <View style={styles.sessionLoading}>
        <LoadingState />
      </View>
    )
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="step/[stepId]" />
          <Stack.Screen name="user/[userId]" />
          <Stack.Screen name="follow-list/[userId]" />
          <Stack.Screen name="journey/[journeyId]" />
          <Stack.Screen name="community/[communityId]" />
          <Stack.Screen name="partner-app/[source]" />
          <Stack.Screen name="search" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="blocked-people" />
          <Stack.Screen name="edit-profile" options={{ presentation: 'modal' }} />
          <Stack.Screen name="journey-form" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        {/* The only screen of an account that is partly deleted. It stays open when deleting stops halfway. */}
        <Stack.Protected guard={isAuthenticated || isDeletionUnfinished}>
          <Stack.Screen name="delete-account" />
        </Stack.Protected>
        <Stack.Protected guard={!isAuthenticated && !isDeletionUnfinished}>
          <Stack.Screen name="auth" />
        </Stack.Protected>
        <Stack.Screen name="+not-found" />
      </Stack>
      {isAuthenticated && <AddNewStepModal />}
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    sessionLoading: {
      flex: 1,
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
    },
  })
