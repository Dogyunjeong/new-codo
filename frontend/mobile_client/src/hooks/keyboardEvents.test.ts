import { describe, expect, it } from 'vitest'
import { getKeyboardEvents } from './keyboardEvents'

describe('getKeyboardEvents', () => {
  it('listens on iOS before and after the keyboard moves', () => {
    expect(getKeyboardEvents('ios')).toEqual({
      showEvents: ['keyboardWillShow', 'keyboardDidShow'],
      hideEvents: ['keyboardWillHide', 'keyboardDidHide'],
    })
  })

  it('listens on Android to the only events there are', () => {
    expect(getKeyboardEvents('android')).toEqual({
      showEvents: ['keyboardDidShow'],
      hideEvents: ['keyboardDidHide'],
    })
  })
})
