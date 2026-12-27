import { useRouter } from 'expo-router'
import React from 'react'
import { LoginScreen } from '../../src/screens/auth/LoginScreen'

export default function LoginRoute() {
  const router = useRouter()

  return (
    <LoginScreen
      onSignUpPress={() => router.push('/auth/signup')}
      onForgotPasswordPress={() => router.push('/auth/forgot-password')}
    />
  )
}
