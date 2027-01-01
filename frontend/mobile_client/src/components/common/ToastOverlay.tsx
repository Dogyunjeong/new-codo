import React, { PropsWithChildren } from 'react'
import { Platform } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'

/**
 * Keeps the toast on top of the screens. iOS draws screens that open as a modal
 * above the whole React tree, so there the toast needs a layer of its own.
 * Android and the web draw them inside the tree, where the toast already comes last.
 */
export const ToastOverlay: React.FC<PropsWithChildren> = ({ children }) => {
  if (Platform.OS === 'ios') {
    return (
      <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>
        {children}
      </FullWindowOverlay>
    )
  }

  return children
}
