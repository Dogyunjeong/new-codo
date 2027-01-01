import { Redirect } from 'expo-router'

/**
 * Signed-out visitors are sent to /auth. Without this file expo-router opens
 * the first screen by name, which is forgot-password.
 */
export default function AuthRoute() {
  return <Redirect href="/auth/login" />
}
