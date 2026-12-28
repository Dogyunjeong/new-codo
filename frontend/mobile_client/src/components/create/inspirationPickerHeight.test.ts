import { describe, expect, it } from 'vitest'
import { getInspirationPickerMinHeight } from './inspirationPickerHeight'

describe('getInspirationPickerMinHeight', () => {
  it('fills three quarters of a phone', () => {
    expect(getInspirationPickerMinHeight({ screenHeight: 800, isKeyboardVisible: false })).toBe(600)
  })

  it('never grows past the height of the sheet', () => {
    expect(getInspirationPickerMinHeight({ screenHeight: 1400, isKeyboardVisible: false })).toBe(
      668
    )
  })

  it('fits above the open keyboard', () => {
    expect(getInspirationPickerMinHeight({ screenHeight: 800, isKeyboardVisible: true })).toBe(360)
  })
})
