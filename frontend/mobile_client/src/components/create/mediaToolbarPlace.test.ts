import { describe, expect, it } from 'vitest'
import { getMediaToolbarPlace } from './mediaToolbarPlace'

describe('getMediaToolbarPlace', () => {
  it('stands below the text while nobody types', () => {
    expect(getMediaToolbarPlace({ isKeyboardVisible: false, openPicker: null })).toBe('belowText')
  })

  it('stays above the keyboard while the step is written', () => {
    expect(getMediaToolbarPlace({ isKeyboardVisible: true, openPicker: null })).toBe(
      'aboveKeyboard'
    )
  })

  it('does not move for the keyboard of a picker', () => {
    expect(getMediaToolbarPlace({ isKeyboardVisible: true, openPicker: 'link' })).toBe('belowText')
  })
})
