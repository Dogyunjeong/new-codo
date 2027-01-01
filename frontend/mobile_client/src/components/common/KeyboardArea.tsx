import React from 'react'
import { KeyboardAvoidingView, KeyboardAvoidingViewProps, Platform } from 'react-native'
import { useIsKeyboardVisible } from '../../hooks/useIsKeyboardVisible'

type KeyboardAreaProps = Omit<KeyboardAvoidingViewProps, 'behavior' | 'enabled'> & {
  /** For a form whose scroll view already makes room for the keyboard on iOS */
  isOnlyForAndroid?: boolean
}

const IosAndWebKeyboardArea: React.FC<KeyboardAreaProps> = ({ isOnlyForAndroid = false, ...props }) => (
  <KeyboardAvoidingView {...props} behavior="padding" enabled={!isOnlyForAndroid} />
)

/**
 * When Android closes the keyboard, it reports a keyboard that starts at the navigation bar.
 * React Native would keep an empty strip of that height, so the padding goes with the keyboard.
 */
const AndroidKeyboardArea: React.FC<KeyboardAreaProps> = ({ isOnlyForAndroid: _, ...props }) => {
  const isKeyboardVisible = useIsKeyboardVisible()

  return <KeyboardAvoidingView {...props} behavior="padding" enabled={isKeyboardVisible} />
}

/** Keeps its content above the on-screen keyboard. */
export const KeyboardArea = Platform.OS === 'android' ? AndroidKeyboardArea : IosAndWebKeyboardArea
