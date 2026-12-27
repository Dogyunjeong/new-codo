import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextInput } from 'react-native'
import type { FieldErrorKey } from './authFieldChecks'

export type FieldErrorKeys<FieldName extends string> = Partial<
  Record<FieldName, FieldErrorKey | undefined>
>

/** `fieldNames` lists the fields from top to bottom. Define it outside the component. */
export const useFieldErrors = <FieldName extends string>(fieldNames: readonly FieldName[]) => {
  const [fieldErrorKeys, setFieldErrorKeys] = useState<FieldErrorKeys<FieldName>>({})
  // A new object asks for the focus again, even for the same field.
  const [focusRequest, setFocusRequest] = useState<{ fieldName: FieldName }>()
  const inputs = useRef<Partial<Record<FieldName, TextInput | null>>>({})

  const focusField = useCallback((fieldName: FieldName) => {
    inputs.current[fieldName]?.focus()
  }, [])

  // Waits for the render, because the fields are locked while a request runs.
  useEffect(() => {
    if (focusRequest) {
      focusField(focusRequest.fieldName)
    }
  }, [focusRequest, focusField])

  const registerInput = (fieldName: FieldName) => (input: TextInput | null) => {
    inputs.current[fieldName] = input
  }

  const setFieldError = useCallback((fieldName: FieldName, errorKey?: FieldErrorKey) => {
    setFieldErrorKeys((previousKeys) => ({ ...previousKeys, [fieldName]: errorKey }))
  }, [])

  const clearFieldErrors = useCallback(() => setFieldErrorKeys({}), [])

  /** Shows the errors, moves the focus to the first wrong field and says if there was one. */
  const showFieldErrors = (errorKeys: FieldErrorKeys<FieldName>): boolean => {
    const firstWrongField = fieldNames.find((fieldName) => errorKeys[fieldName])
    setFieldErrorKeys(errorKeys)

    if (!firstWrongField) {
      return false
    }

    setFocusRequest({ fieldName: firstWrongField })
    return true
  }

  return {
    fieldErrorKeys,
    registerInput,
    focusField,
    setFieldError,
    clearFieldErrors,
    showFieldErrors,
  }
}
