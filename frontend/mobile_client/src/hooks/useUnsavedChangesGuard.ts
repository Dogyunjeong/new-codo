import { NavigationAction, useNavigation, usePreventRemove } from '@react-navigation/native'
import { useState } from 'react'

interface UnsavedChangesGuardOptions {
  hasUnsavedChanges: boolean
  /** True keeps the screen open without asking. Leave it out when a save may go on after the screen closes. */
  isSaving?: boolean
  /** Runs right before the screen closes without saving */
  onDiscard?: () => void
}

/**
 * Stops every way out of the screen (the close button, Android back, the iOS
 * swipe down and browser back) and asks before the changes are lost.
 */
export const useUnsavedChangesGuard = ({
  hasUnsavedChanges,
  isSaving = false,
  onDiscard,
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
    onDiscard?.()
    // React Navigation lets an action through when it is sent a second time.
    navigation.dispatch(stoppedAction)
  }

  return { isDiscardQuestionVisible: stoppedAction !== undefined, keepEditing, discardChanges }
}
