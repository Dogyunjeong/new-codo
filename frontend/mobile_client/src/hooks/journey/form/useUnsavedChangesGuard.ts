import { NavigationAction, useNavigation, usePreventRemove } from '@react-navigation/native'
import { useState } from 'react'

interface UnsavedChangesGuardOptions {
  hasUnsavedChanges: boolean
  isSaving: boolean
}

/**
 * Stops every way out of the screen (the close button, Android back, the iOS
 * swipe down and browser back) and asks before the changes are lost.
 */
export const useUnsavedChangesGuard = ({
  hasUnsavedChanges,
  isSaving,
}: UnsavedChangesGuardOptions) => {
  const navigation = useNavigation()
  const [stoppedAction, setStoppedAction] = useState<NavigationAction>()

  usePreventRemove(hasUnsavedChanges || isSaving, ({ data }) => {
    // A save can't be taken back, so there is nothing to ask until it ends.
    if (isSaving) {
      return
    }

    setStoppedAction(data.action)
  })

  const keepEditing = () => setStoppedAction(undefined)

  const discardChanges = () => {
    if (!stoppedAction) {
      return
    }

    setStoppedAction(undefined)
    // React Navigation lets an action through when it is sent a second time.
    navigation.dispatch(stoppedAction)
  }

  return { isDiscardQuestionVisible: stoppedAction !== undefined, keepEditing, discardChanges }
}
