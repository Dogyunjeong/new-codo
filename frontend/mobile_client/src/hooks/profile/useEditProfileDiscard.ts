import { useNavigation } from 'expo-router'
import { usePreventRemove } from '@react-navigation/native'
import { useState } from 'react'

type NavigationAction = Parameters<
  Parameters<typeof usePreventRemove>[1]
>[0]['data']['action']

/** Asks before the close button, a swipe or the system's back throws away changes. */
export const useEditProfileDiscard = (hasUnsavedChanges: boolean) => {
  const navigation = useNavigation()
  const [heldBackAction, setHeldBackAction] = useState<NavigationAction>()

  usePreventRemove(hasUnsavedChanges, ({ data }) => setHeldBackAction(data.action))

  const keepEditing = () => setHeldBackAction(undefined)

  const discardChanges = () => {
    if (!heldBackAction) {
      return
    }

    setHeldBackAction(undefined)
    // React Navigation lets an action through that it already held back once.
    navigation.dispatch(heldBackAction)
  }

  return { isAskingToDiscard: heldBackAction !== undefined, keepEditing, discardChanges }
}
