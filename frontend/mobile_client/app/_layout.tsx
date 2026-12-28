import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter'
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { SplashScreen, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import 'react-native-reanimated'

import '../src/i18n'
import { LoadingState } from '../src/components/common/LoadingState'
import { ToastProvider } from '../src/components/common/Toast'
import { Theme } from '../src/constants/theme'
import { AddStepModalProvider } from '../src/contexts/AddStepModalContext'
import { AuthProvider, useAuth } from '../src/contexts/AuthContext'
import { listenForBrowserBack } from '../src/hooks/browserBackBlocking'
import { useUndoUnfinishedStepSharing } from '../src/hooks/journey/detail/useUndoUnfinishedStepSharing'
import { useTheme } from '../src/hooks/useTheme'
import { useThemedStyles } from '../src/hooks/useThemedStyles'
import { AddNewStepModal } from '../src/screens/AddNewStepModal'

SplashScreen.preventAutoHideAsync()

// Phones have no browser history. Here, because it has to come before the router's own listener.
if (Platform.OS === 'web') {
  listenForBrowserBack()
}

const createNavigationTheme = (theme: Theme) => {
  const baseTheme = theme.colorScheme === 'dark' ? DarkTheme : DefaultTheme

  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.background,
      text: theme.colors.primaryText,
      border: theme.colors.border,
    },
  }
}

/**
 * `isLoading` also turns true during every sign-in and sign-out. Only the first
 * wait may replace the screens: unmounting the login form while it submits
 * would lose what the person typed.
 */
const useIsSessionRestored = () => {
  const { isLoading } = useAuth()
  const [isSessionRestored, setIsSessionRestored] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      setIsSessionRestored(true)
    }
  }, [isLoading])

  return isSessionRestored
}

function RootNavigator() {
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

export default function RootLayout() {
  const theme = useTheme()
  const navigationTheme = useMemo(() => createNavigationTheme(theme), [theme])
  const [areFontsLoaded, fontsError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  })
  // Without Inter the system font is still readable, so an error must not block the app.
  const isReadyToRender = areFontsLoaded || fontsError !== null

  useEffect(() => {
    if (isReadyToRender) {
      SplashScreen.hideAsync()
    }
  }, [isReadyToRender])

  if (!isReadyToRender) {
    return null
  }

  return (
    <AuthProvider>
      <ThemeProvider value={navigationTheme}>
        <ToastProvider>
          <AddStepModalProvider>
            <RootNavigator />
          </AddStepModalProvider>
        </ToastProvider>
        <StatusBar style="auto" />
      </ThemeProvider>
    </AuthProvider>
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
