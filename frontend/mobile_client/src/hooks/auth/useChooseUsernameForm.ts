import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { checkUsername, FieldErrorKey } from './authFieldChecks'
import type { AuthMessageKey } from './useAuthRequest'
import { useFieldErrors } from './useFieldErrors'
import { getFailedSaveResult, useSaveUsername } from './useSaveUsername'
import { useUsernameSuggestion } from './useUsernameSuggestion'

const CHOOSE_USERNAME_FIELD_NAMES = ['username'] as const

/** The person keeps a suggested username, or types one in a field that replaces it. */
export const useChooseUsernameForm = () => {
  const { user, failedSignUpUsername } = useAuth()
  const { suggestedUsername, isMakingSuggestion, makeSuggestion, discardSuggestion } =
    useUsernameSuggestion(user?.username)
  const { isSaving, saveUsername, finishSaving } = useSaveUsername()
  const { fieldErrorKeys, registerInput, setFieldError, clearFieldErrors, showFieldErrors } =
    useFieldErrors(CHOOSE_USERNAME_FIELD_NAMES)
  const [hasFirstSuggestion] = useState(suggestedUsername !== undefined)
  // A username typed at sign-up that could not be saved waits in the field.
  const [failedSignUpSave] = useState(
    failedSignUpUsername && getFailedSaveResult(failedSignUpUsername.code)
  )
  const [isTypingOwn, setIsTypingOwn] = useState(failedSignUpUsername !== null)
  const [isTypingOwnRequested, setIsTypingOwnRequested] = useState(false)
  const [typedUsername, setTypedUsername] = useState(failedSignUpUsername?.username ?? '')
  const [messageKey, setMessageKey] = useState<AuthMessageKey | undefined>(
    failedSignUpSave?.status === 'failed' ? 'auth.messages.usernameNotSaved' : undefined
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

  useEffect(() => {
    if (failedSignUpSave?.status === 'refused') {
      setFieldError('username', failedSignUpSave.usernameErrorKey)
    }
  }, [failedSignUpSave, setFieldError])

  const shuffle = async () => {
    setMessageKey(undefined)
    const isSuggestionMade = await makeSuggestion()

    if (!isSuggestionMade) {
      setMessageKey('auth.messages.suggestionFailed')
    }
  }

  const typeOwn = () => {
    setMessageKey(undefined)
    setTypedUsername(suggestedUsername ?? '')
    setIsTypingOwnRequested(true)
    setIsTypingOwn(true)
  }

  const goBackToSuggestions = async () => {
    setMessageKey(undefined)
    clearFieldErrors()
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

  const changeTypedUsername = (text: string) => {
    setTypedUsername(text)
    setFieldError('username', undefined)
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
    setTypedUsername(refusedUsername)
    setIsTypingOwn(true)
    showFieldErrors({ username: usernameErrorKey })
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

    if (showFieldErrors({ username: checkUsername(typedUsername) })) {
      return
    }

    const result = await saveUsername(typedUsername.trim())

    switch (result.status) {
      case 'saved':
        return
      case 'refused':
        showFieldErrors({ username: result.usernameErrorKey })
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
    typedUsername,
    changeTypedUsername,
    usernameErrorKey: fieldErrorKeys.username,
    registerInput,
    messageKey,
    isSaving,
    isBusy: isSaving || isMakingSuggestion || (!isTypingOwn && !suggestedUsername),
    shuffle,
    typeOwn,
    goBackToSuggestions,
    submit,
  }
}
