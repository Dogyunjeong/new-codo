import { useRouter } from 'expo-router'
import React from 'react'
import { SignupScreen } from '../../src/screens/auth/SignupScreen'

export default function SignupRoute() {
  const router = useRouter()

  // Goes back to login when it is open below, and replaces this screen when it is not.
  return <SignupScreen onLogInPress={() => router.dismissTo('/auth/login')} />
}
