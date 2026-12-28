import { describe, expect, it } from 'vitest'
import { getNextRadioIndex } from './getNextRadioIndex'

describe('getNextRadioIndex in a list', () => {
  const list = { optionsCount: 3 }

  it('moves to the next and the previous option', () => {
    expect(getNextRadioIndex({ ...list, key: 'ArrowDown', focusedIndex: 0 })).toBe(1)
    expect(getNextRadioIndex({ ...list, key: 'ArrowRight', focusedIndex: 0 })).toBe(1)
    expect(getNextRadioIndex({ ...list, key: 'ArrowUp', focusedIndex: 2 })).toBe(1)
    expect(getNextRadioIndex({ ...list, key: 'ArrowLeft', focusedIndex: 2 })).toBe(1)
  })

  it('goes round at both ends', () => {
    expect(getNextRadioIndex({ ...list, key: 'ArrowDown', focusedIndex: 2 })).toBe(0)
    expect(getNextRadioIndex({ ...list, key: 'ArrowUp', focusedIndex: 0 })).toBe(2)
  })

  it('ignores other keys', () => {
    expect(getNextRadioIndex({ ...list, key: 'Tab', focusedIndex: 0 })).toBeUndefined()
  })
})

describe('getNextRadioIndex in a grid', () => {
  const grid = { optionsCount: 30, optionsPerRow: 7 }

  it('moves up and down by a row', () => {
    expect(getNextRadioIndex({ ...grid, key: 'ArrowDown', focusedIndex: 3 })).toBe(10)
    expect(getNextRadioIndex({ ...grid, key: 'ArrowUp', focusedIndex: 10 })).toBe(3)
    expect(getNextRadioIndex({ ...grid, key: 'ArrowRight', focusedIndex: 6 })).toBe(7)
  })

  it('stays where it is at the edges', () => {
    expect(getNextRadioIndex({ ...grid, key: 'ArrowDown', focusedIndex: 25 })).toBe(25)
    expect(getNextRadioIndex({ ...grid, key: 'ArrowUp', focusedIndex: 3 })).toBe(3)
    expect(getNextRadioIndex({ ...grid, key: 'ArrowRight', focusedIndex: 29 })).toBe(29)
    expect(getNextRadioIndex({ ...grid, key: 'ArrowLeft', focusedIndex: 0 })).toBe(0)
  })
})
