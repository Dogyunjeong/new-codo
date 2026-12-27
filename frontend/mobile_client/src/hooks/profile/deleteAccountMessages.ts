import type { ParseKeys } from 'i18next'
import type { AccountDeletionError } from '../../services/auth/AccountDeletionError'
import type { IdentityMethod } from '../../services/auth/identityConfirmation'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import type { FieldErrorKey } from '../auth/authFieldChecks'

export type DeleteAccountMessageKey = Extract<
  ParseKeys,
  `profile.deleteAccount.messages.${string}` | 'auth.messages.tooManyAttempts'
>

type AccountChangedMessageKey = Extract<
  ParseKeys,
  `profile.deleteAccount.accountChanged.${string}`
>

const CANCELLED_MESSAGE_KEYS: Record<IdentityMethod, DeleteAccountMessageKey> = {
  // Typing a password can't be cancelled.
  password: 'profile.deleteAccount.messages.identityFailed',
  google: 'profile.deleteAccount.messages.googleCancelled',
  apple: 'profile.deleteAccount.messages.appleCancelled',
}

const WRONG_ACCOUNT_MESSAGE_KEYS: Record<IdentityMethod, DeleteAccountMessageKey> = {
  // A password is always checked for the signed-in account.
  password: 'profile.deleteAccount.messages.identityFailed',
  google: 'profile.deleteAccount.messages.wrongGoogleAccount',
  apple: 'profile.deleteAccount.messages.wrongAppleAccount',
}

/** Shown under the password field. Undefined when the problem isn't the password. */
export const getPasswordErrorKey = (
  errorCode: SignInErrorCode,
  method: IdentityMethod
): FieldErrorKey | undefined => {
  if (errorCode === 'wrongCredentials' && method === 'password') {
    return 'auth.fieldErrors.passwordWrong'
  }

  return undefined
}

/** Why confirming who it is failed. Nothing was deleted yet. */
export const getIdentityMessageKey = (
  errorCode: SignInErrorCode,
  method: IdentityMethod
): DeleteAccountMessageKey => {
  switch (errorCode) {
    case 'offline':
      return 'profile.deleteAccount.messages.offline'
    case 'tooManyAttempts':
      return 'auth.messages.tooManyAttempts'
    case 'cancelled':
      return CANCELLED_MESSAGE_KEYS[method]
    case 'wrongAccount':
      return WRONG_ACCOUNT_MESSAGE_KEYS[method]
    default:
      return 'profile.deleteAccount.messages.identityFailed'
  }
}

/** For a toast, because the screen of that account is gone. Undefined when the account didn't change. */
export const getAccountChangedMessageKey = ({
  failedStep,
  reason,
}: AccountDeletionError): AccountChangedMessageKey | undefined => {
  if (reason !== 'accountChanged') {
    return undefined
  }

  return failedStep === 'start'
    ? 'profile.deleteAccount.accountChanged.nothingDeleted'
    : 'profile.deleteAccount.accountChanged.unfinished'
}

/** What is left after deleting stopped halfway. */
export const getUnfinishedMessageKey = ({
  failedStep,
  reason,
}: AccountDeletionError): DeleteAccountMessageKey => {
  const isOffline = reason === 'offline'

  if (failedStep === 'login') {
    return isOffline
      ? 'profile.deleteAccount.messages.loginLeftOffline'
      : 'profile.deleteAccount.messages.loginLeft'
  }

  return isOffline
    ? 'profile.deleteAccount.messages.contentLeftOffline'
    : 'profile.deleteAccount.messages.contentLeft'
}
