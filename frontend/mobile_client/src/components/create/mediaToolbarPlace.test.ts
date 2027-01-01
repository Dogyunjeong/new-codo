import { describe, expect, it } from 'vitest'
import { getMediaToolbarPlace } from './mediaToolbarPlace'

describe('getMediaToolbarPlace', () => {
  it('stands below the text while the keyboard is closed', () => {
    expect(getMediaToolbarPlace({ isKeyboardVisible: false, isTextFocused: true })).toBe('belowText')
  })

  it('stays above the keyboard while the step is written', () => {
    expect(getMediaToolbarPlace({ isKeyboardVisible: true, isTextFocused: true })).toBe(
      'aboveKeyboard'
    )
  })

  it('does not move for the keyboard of a picker', () => {
    expect(getMediaToolbarPlace({ isKeyboardVisible: true, isTextFocused: false })).toBe('belowText')
  })
})
