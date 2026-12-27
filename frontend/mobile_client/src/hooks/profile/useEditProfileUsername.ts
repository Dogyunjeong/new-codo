import type { UsernameErrorCode } from '@base/shared-api-controllers/firestore'
import type { UsernameStatus } from '@base/shared-types'
import { useEffect, useRef, useState } from 'react'
import type { TextInput } from 'react-native'
import { ProfileService } from '../../services/ProfileService'

const TYPING_PAUSE_MS = 500

interface RefusedUsername {
  username: string
  problem: UsernameErrorCode
}

const toUsernameProblem = (status: UsernameStatus): UsernameErrorCode | undefined => {
  switch (status) {
    case 'available':
    case 'own':
      return undefined
    case 'taken':
    case 'reserved':
    case 'invalid':
      return status
  }
}

/**
 * Checks a new username when typing pauses. `newUsername` is undefined while the
 * person keeps their own. Save asks once more, so a check that fails says nothing.
 */
export const useEditProfileUsername = (newUsername: string | undefined, isSaving: boolean) => {
  const usernameInputRef = useRef<TextInput>(null)
  const [refusedUsername, setRefusedUsername] = useState<RefusedUsername>()
  const [refusedSavesCount, setRefusedSavesCount] = useState(0)

  useEffect(() => {
    // Save gives the newer answer, so a check that still runs must not replace it.
    if (newUsername === undefined || isSaving) {
      return
    }

    let isOutdated = false

    const checkUsername = async () => {
      const check = await ProfileService.getInstance()
        .checkUsername(newUsername)
        .catch(() => null)

      if (!check || isOutdated) {
        return
      }

      const problem = toUsernameProblem(check.status)
      setRefusedUsername(problem && { username: newUsername, problem })
    }

    const typingPauseTimer = setTimeout(checkUsername, TYPING_PAUSE_MS)

    return () => {
      isOutdated = true
      clearTimeout(typingPauseTimer)
    }
  }, [newUsername, isSaving])

  // After the render that unlocks the field: a locked one can't take the focus.
  useEffect(() => {
    if (refusedSavesCount > 0) {
      usernameInputRef.current?.focus()
    }
  }, [refusedSavesCount])

  const showRefusedUsername = (username: string, problem: UsernameErrorCode) => {
    setRefusedUsername({ username, problem })
    setRefusedSavesCount((previousCount) => previousCount + 1)
  }

  return {
    usernameProblem:
      refusedUsername?.username === newUsername ? refusedUsername?.problem : undefined,
    usernameInputRef,
    showRefusedUsername,
  }
}
