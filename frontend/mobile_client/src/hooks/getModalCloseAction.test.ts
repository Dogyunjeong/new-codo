import { describe, expect, it } from 'vitest'
import { getModalCloseAction } from './getModalCloseAction'

describe('getModalCloseAction', () => {
  it('closes only the keyboard with Back on Android', () => {
    expect(getModalCloseAction('android', true)).toBe('closeKeyboard')
  })

  it('closes the modal with Back on Android once the keyboard is gone', () => {
    expect(getModalCloseAction('android', false)).toBe('closeModal')
  })

  it('closes the modal when it is swiped away on iOS, keyboard or not', () => {
    expect(getModalCloseAction('ios', true)).toBe('closeModal')
    expect(getModalCloseAction('ios', false)).toBe('closeModal')
  })
})
