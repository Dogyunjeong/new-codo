import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts,
} from '@expo-google-fonts/inter'
import { ThemeProvider } from '@react-navigation/native'
import { SplashScreen } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo } from 'react'
import { Platform } from 'react-native'
import 'react-native-reanimated'

import '../src/i18n'
import { ToastProvider } from '../src/components/common/Toast'
import { createNavigationTheme } from '../src/components/navigation/createNavigationTheme'
import { RootNavigator } from '../src/components/navigation/RootNavigator'
import { AddStepModalProvider } from '../src/contexts/AddStepModalContext'
import { AuthProvider } from '../src/contexts/AuthContext'
import { listenForBrowserBack } from '../src/hooks/browserBackBlocking'
import { useTheme } from '../src/hooks/useTheme'

SplashScreen.preventAutoHideAsync()

// Phones have no browser history. Here, because it has to come before the router's own listener.
if (Platform.OS === 'web') {
  listenForBrowserBack()
}

export default function RootLayout() {
  const theme = useTheme()
  const navigationTheme = useMemo(() => createNavigationTheme(theme), [theme])
  const [areFontsLoaded, fontsError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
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
