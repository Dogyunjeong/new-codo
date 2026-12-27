import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import type { NewStepFormValues } from '../../components/create/newStepTypes'
import { keepNewStepDraft } from './newStepDraftStorage'

interface UseKeepDraftInBackgroundOptions {
  userId: string
  draft: NewStepFormValues
  isEnabled: boolean
}

/**
 * A phone may end the app while it is in the background. iOS always does when the
 * person changes the camera permission, which our own Open Settings button leads to.
 */
export const useKeepDraftInBackground = ({
  userId,
  draft,
  isEnabled,
}: UseKeepDraftInBackgroundOptions) => {
  const latestDraft = useRef(draft)

  useEffect(() => {
    latestDraft.current = draft
  }, [draft])

  useEffect(() => {
    if (!isEnabled) {
      return
    }

    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState !== 'background') {
        return
      }

      keepNewStepDraft(userId, latestDraft.current).catch((error) =>
        console.error('[NewStepDraft] Failed to keep the draft in the background:', error)
      )
    })

    return () => subscription.remove()
  }, [userId, isEnabled])
}
