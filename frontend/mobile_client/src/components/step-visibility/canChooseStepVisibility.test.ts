import { describe, expect, it } from 'vitest'
import { canChooseStepVisibility } from './canChooseStepVisibility'

describe('canChooseStepVisibility', () => {
  it('is true in a public journey', () => {
    expect(canChooseStepVisibility({ journey: { isPrivate: false } })).toBe(true)
  })

  it('is false in a private journey, which already hides all its steps', () => {
    expect(canChooseStepVisibility({ journey: { isPrivate: true } })).toBe(false)
  })

  it('is false without a journey, because such a step cannot be opened again', () => {
    expect(canChooseStepVisibility({ journey: null })).toBe(false)
  })
})
