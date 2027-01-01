import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import type { FieldErrorKey } from './authFieldChecks'
import type { AuthMessageKey } from './useAuthRequest'
import { useSaveUsername } from './useSaveUsername'
import { useTypedUsernameField } from './useTypedUsernameField'
import { useUsernameSuggestion } from './useUsernameSuggestion'

/** The person keeps a suggested username, or types one in a field that replaces it. */
export const useChooseUsernameForm = () => {
  const { user, failedSignUpUsername } = useAuth()
  const { suggestedUsername, isMakingSuggestion, makeSuggestion, discardSuggestion } =
    useUsernameSuggestion(user?.username)
  const { isSaving, saveUsername, finishSaving } = useSaveUsername()
  const typedUsernameField = useTypedUsernameField()
  const [hasFirstSuggestion] = useState(suggestedUsername !== undefined)
  const [isTypingOwn, setIsTypingOwn] = useState(failedSignUpUsername !== null)
  const [isTypingOwnRequested, setIsTypingOwnRequested] = useState(false)
  const [messageKey, setMessageKey] = useState<AuthMessageKey | undefined>(
    typedUsernameField.hasSignUpSaveFailed ? 'auth.messages.usernameNotSaved' : undefined
  )

  const makeFirstSuggestion = useCallback(async () => {
    const isSuggestionMade = await makeSuggestion()

    if (!isSuggestionMade) {
      setMessageKey(undefined)
      setIsTypingOwn(true)
    }
  }, [makeSuggestion])

  useEffect(() => {
    if (!hasFirstSuggestion) {
      makeFirstSuggestion()
    }
  }, [hasFirstSuggestion, makeFirstSuggestion])

  const shuffle = async () => {
    setMessageKey(undefined)
    const isSuggestionMade = await makeSuggestion()

    if (!isSuggestionMade) {
      setMessageKey('auth.messages.suggestionFailed')
    }
  }

  const typeOwn = () => {
    setMessageKey(undefined)
    typedUsernameField.fillIn(suggestedUsername ?? '')
    setIsTypingOwnRequested(true)
    setIsTypingOwn(true)
  }

  const goBackToSuggestions = async () => {
    setMessageKey(undefined)
    typedUsernameField.clearError()
    setIsTypingOwnRequested(false)
    setIsTypingOwn(false)

    if (suggestedUsername) {
      return
    }

    const isSuggestionMade = await makeSuggestion()

    if (!isSuggestionMade) {
      setIsTypingOwn(true)
      setMessageKey('auth.messages.suggestionFailed')
    }
  }

  const replaceRefusedSuggestion = async (
    refusedUsername: string,
    usernameErrorKey: FieldErrorKey
  ) => {
    const isSuggestionMade = await makeSuggestion()

    if (isSuggestionMade) {
      setMessageKey('auth.messages.suggestionTaken')
      return
    }

    // The refused name is of no use anymore, so the person continues in the field.
    discardSuggestion()
    typedUsernameField.fillIn(refusedUsername)
    setIsTypingOwn(true)
    typedUsernameField.showError(usernameErrorKey)
  }

  const submitSuggestion = async (username: string) => {
    setMessageKey(undefined)
    const result = await saveUsername(username)

    switch (result.status) {
      case 'saved':
        return
      case 'refused':
        await replaceRefusedSuggestion(username, result.usernameErrorKey)
        break
      case 'failed':
        setMessageKey('auth.messages.usernameNotSaved')
    }

    finishSaving()
  }

  const submitTypedUsername = async () => {
    setMessageKey(undefined)

    if (typedUsernameField.showMistake()) {
      return
    }

    const result = await saveUsername(typedUsernameField.typedUsername.trim())

    switch (result.status) {
      case 'saved':
        return
      case 'refused':
        typedUsernameField.showError(result.usernameErrorKey)
        break
      case 'failed':
        setMessageKey('auth.messages.usernameNotSaved')
    }

    finishSaving()
  }

  const submit = () => {
    if (isTypingOwn) {
      submitTypedUsername()
      return
    }

    if (suggestedUsername) {
      submitSuggestion(suggestedUsername)
    }
  }

  return {
    suggestedUsername,
    isTypingOwn,
    /** False when the field opened because no suggestion could be made. */
    isTypingOwnRequested,
    typedUsername: typedUsernameField.typedUsername,
    changeTypedUsername: typedUsernameField.changeTypedUsername,
    usernameErrorKey: typedUsernameField.usernameErrorKey,
    registerInput: typedUsernameField.registerInput,
    messageKey,
    isSaving,
    isBusy: isSaving || isMakingSuggestion || (!isTypingOwn && !suggestedUsername),
    shuffle,
    typeOwn,
    goBackToSuggestions,
    submit,
  }
}
