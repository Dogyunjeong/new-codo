import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { AccountDeletionError, FailedDeletionStep } from '../../services/auth/AccountDeletionError'
import type { IdentityMethod } from '../../services/auth/identityConfirmation'
import { SignInError } from '../../services/auth/SignInError'
import { toSignInError } from '../../services/auth/toSignInError'
import {
  getEndedSessionMessageKey,
  getIdentityMessageKey,
  getPasswordErrorKey,
  getSignedOutMessageKey,
  getUnfinishedMessageKey,
} from './deleteAccountMessages'

const i18n = createInstance()
i18n.init({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
})

const readIdentityText = (firebaseCode: string, method: IdentityMethod): string => {
  const { code } = toSignInError({ code: firebaseCode })

  return i18n.t(getPasswordErrorKey(code, method) ?? getIdentityMessageKey(code, method))
}

describe('the text after signing in again failed', () => {
  it.each<[string, IdentityMethod, string]>([
    ['auth/wrong-password', 'password', 'That password is wrong. Try again.'],
    ['auth/invalid-credential', 'password', 'That password is wrong. Try again.'],
    ['auth/invalid-credential', 'google', 'We couldn’t confirm it’s you. Try again.'],
    ['auth/user-mismatch', 'google', 'That’s a different Google account. Choose the one you use here.'],
    ['auth/user-mismatch', 'apple', 'That’s a different Apple account. Use the one you log in with here.'],
    ['auth/popup-closed-by-user', 'google', 'You closed Google before we could confirm it’s you. Try again.'],
    ['ERR_REQUEST_CANCELED', 'apple', 'You closed Apple before we could confirm it’s you. Try again.'],
    ['auth/network-request-failed', 'password', 'You’re offline. Connect to the internet and try again.'],
    ['auth/network-request-failed', 'google', 'You’re offline. Connect to the internet and try again.'],
    ['auth/too-many-requests', 'password', 'Too many attempts. Wait a few minutes and try again.'],
    ['auth/internal-error', 'apple', 'We couldn’t confirm it’s you. Try again.'],
  ])('%s with %s', (firebaseCode, method, text) => {
    expect(readIdentityText(firebaseCode, method)).toBe(text)
  })
})

describe('the text after deleting stopped halfway', () => {
  it.each<[FailedDeletionStep, string, string]>([
    ['content', 'unavailable', 'profile.deleteAccount.messages.contentLeftOffline'],
    ['content', 'permission-denied', 'profile.deleteAccount.messages.contentLeft'],
    ['login', 'auth/network-request-failed', 'profile.deleteAccount.messages.loginLeftOffline'],
    ['login', 'auth/requires-recent-login', 'profile.deleteAccount.messages.loginLeft'],
  ])('%s, %s', (failedStep, code, messageKey) => {
    expect(getUnfinishedMessageKey(new AccountDeletionError(failedStep, { code }))).toBe(messageKey)
  })

  it('says that the content is gone but the login is not', () => {
    const error = new AccountDeletionError('login', { code: 'auth/requires-recent-login' })

    expect(i18n.t(getUnfinishedMessageKey(error))).toContain(
      'Your content is gone, but your login isn’t deleted yet.'
    )
  })
})

describe('the text after the account was switched', () => {
  it.each<[FailedDeletionStep, string]>([
    ['start', 'nothing was deleted'],
    ['content', 'Log in to it again to finish'],
    ['login', 'Log in to it again to finish'],
  ])('at %s', (failedStep, text) => {
    const error = new AccountDeletionError(failedStep, { code: 'account-changed' })
    const messageKey = getSignedOutMessageKey(error)

    expect(messageKey && i18n.t(messageKey)).toContain(text)
  })

  it('is left out for every other reason', () => {
    const error = new AccountDeletionError('content', { code: 'unavailable' })

    expect(getSignedOutMessageKey(error)).toBeUndefined()
  })
})

describe('the text after the session ended', () => {
  it('never says that the login is deleted', () => {
    const error = new AccountDeletionError('login', new SignInError('sessionEnded'))
    const messageKey = getSignedOutMessageKey(error)

    expect(messageKey && i18n.t(messageKey)).toContain('we couldn’t confirm that your login is deleted')
    expect(messageKey).toBe(getEndedSessionMessageKey(true))
  })

  it('says that nothing was deleted when no deletion had begun', () => {
    expect(i18n.t(getEndedSessionMessageKey(false))).toContain('nothing was deleted')
  })
})
