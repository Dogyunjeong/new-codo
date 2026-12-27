import { FirebaseError } from 'firebase/app'
import { describe, expect, it } from 'vitest'
import { isPermissionDenied } from '../isPermissionDenied'
import { isJourneyAccessDenied } from './isJourneyAccessDenied'

describe('isJourneyAccessDenied', () => {
  it('recognises a refusal from Firebase', () => {
    expect(isJourneyAccessDenied(new FirebaseError('permission-denied', 'refused'))).toBe(true)
  })

  it('does not count another error with the same code, which a step does', () => {
    const otherError = Object.assign(new Error('refused'), { code: 'permission-denied' })

    expect(isJourneyAccessDenied(otherError)).toBe(false)
    expect(isPermissionDenied(otherError)).toBe(true)
  })

  it('does not count another failure', () => {
    expect(isJourneyAccessDenied(new FirebaseError('unavailable', 'offline'))).toBe(false)
    expect(isJourneyAccessDenied('permission-denied')).toBe(false)
  })
})
