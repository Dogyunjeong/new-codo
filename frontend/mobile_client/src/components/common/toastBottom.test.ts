import { describe, expect, it } from 'vitest'
import { getToastBottom } from './toastBottom'

const phone = { safeAreaBottom: 34, gap: 16 }

describe('getToastBottom', () => {
  it('stands above the tab bar', () => {
    expect(getToastBottom({ ...phone, isKeyboardVisible: false, keyboardHeight: 0 })).toBe(118)
  })

  it('stands above the open keyboard', () => {
    expect(getToastBottom({ ...phone, isKeyboardVisible: true, keyboardHeight: 301 })).toBe(351)
  })

  it('comes down when the keyboard closes together with the screen that opened it', () => {
    expect(getToastBottom({ ...phone, isKeyboardVisible: false, keyboardHeight: 301 })).toBe(118)
  })
})
