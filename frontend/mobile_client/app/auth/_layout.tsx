import { Stack } from 'expo-router'
import React from 'react'
import { useAuth } from '../../src/contexts/AuthContext'
import { AuthEmailProvider } from '../../src/hooks/auth/useAuthEmail'

/**
 * A new account without a chosen username is not signed in yet, so its owner
 * stays here and sees only that one screen.
 */
export default function AuthLayout() {
  const { isUsernameChoicePending } = useAuth()

  return (
    <AuthEmailProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={isUsernameChoicePending}>
          <Stack.Screen name="choose-username" />
        </Stack.Protected>
        <Stack.Protected guard={!isUsernameChoicePending}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot-password" />
        </Stack.Protected>
      </Stack>
    </AuthEmailProvider>
  )
}
