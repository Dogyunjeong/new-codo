import { useRouter } from 'expo-router'
import React from 'react'
import { ForgotPasswordScreen } from '../../src/screens/auth/ForgotPasswordScreen'

export default function ForgotPasswordRoute() {
  const router = useRouter()

  // Goes back to login when it is open below, and replaces this screen when it is not.
  return <ForgotPasswordScreen onBackToLogInPress={() => router.dismissTo('/auth/login')} />
}
