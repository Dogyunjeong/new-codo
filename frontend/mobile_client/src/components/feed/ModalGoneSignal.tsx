import React, { useEffect } from 'react'

interface ModalGoneSignalProps {
  /** Must be stable: a new function counts as gone. */
  onModalGone: () => void
}

/**
 * Put it inside a modal to hear when the modal has left the screen. React Native
 * and react-native-web both keep a modal's children until its closing animation
 * is over, and the shared BottomSheet has no callback for that moment.
 */
export const ModalGoneSignal: React.FC<ModalGoneSignalProps> = ({ onModalGone }) => {
  useEffect(() => () => onModalGone(), [onModalGone])

  return null
}
