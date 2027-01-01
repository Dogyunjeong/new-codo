import type { ParseKeys } from 'i18next'
import { ACCOUNT_FIELD_RULES } from '../../config/accountFieldRules'

/** The translation key of what is wrong with a field, or undefined when it is fine. */
export type FieldErrorKey = Extract<ParseKeys, `auth.fieldErrors.${string}`>

type FieldCheck = (value: string) => FieldErrorKey | undefined

export const checkName: FieldCheck = (name) => {
  const nameLength = name.trim().length

  if (nameLength < ACCOUNT_FIELD_RULES.NAME_MIN_LENGTH) {
    return 'auth.fieldErrors.nameMissing'
  }

  if (nameLength > ACCOUNT_FIELD_RULES.NAME_MAX_LENGTH) {
    return 'auth.fieldErrors.nameTooLong'
  }

  return undefined
}

/** 3 to 30 letters, numbers and underscores. The server checks whether it is free. */
export const checkUsername: FieldCheck = (username) => {
  const trimmedUsername = username.trim()
  const isUsernameValid =
    trimmedUsername.length >= ACCOUNT_FIELD_RULES.USERNAME_MIN_LENGTH &&
    trimmedUsername.length <= ACCOUNT_FIELD_RULES.USERNAME_MAX_LENGTH &&
    ACCOUNT_FIELD_RULES.USERNAME_REGEX.test(trimmedUsername)

  if (!isUsernameValid) {
    return 'auth.fieldErrors.usernameInvalid'
  }

  return undefined
}

export const checkEmail: FieldCheck = (email) => {
  if (!ACCOUNT_FIELD_RULES.EMAIL_REGEX.test(email.trim())) {
    return 'auth.fieldErrors.emailInvalid'
  }

  return undefined
}

/** For logging in: an existing password may be older than today's length rule. */
export const checkExistingPassword: FieldCheck = (password) => {
  if (password.length === 0) {
    return 'auth.fieldErrors.passwordMissing'
  }

  return undefined
}

export const checkNewPassword: FieldCheck = (password) => {
  if (password.length < ACCOUNT_FIELD_RULES.PASSWORD_MIN_LENGTH) {
    return 'auth.fieldErrors.passwordTooShort'
  }

  return undefined
}
