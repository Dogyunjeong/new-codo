import { describe, expect, it } from 'vitest'
import { getTextOnOneLine } from './getTextOnOneLine'

describe('getTextOnOneLine', () => {
  it('puts the words of several lines on one', () => {
    expect(getTextOnOneLine(' One\n\ntwo ')).toBe('One two')
  })
})
