import { describe, expect, it } from 'vitest'
import { canOpenModal } from './modalTurn'

const MOVED_AT = 1_000_000

describe('canOpenModal', () => {
  it('opens the first modal', () => {
    expect(canOpenModal({ isModalOpen: false, lastMovedAt: null }, MOVED_AT)).toBe(true)
  })

  it('opens no second modal, however long the first one is open', () => {
    const turnState = { isModalOpen: true, lastMovedAt: MOVED_AT }

    expect(canOpenModal(turnState, MOVED_AT + 60_000)).toBe(false)
  })

  it('refuses a second press before the first modal is on screen', () => {
    expect(canOpenModal({ isModalOpen: false, lastMovedAt: MOVED_AT }, MOVED_AT)).toBe(false)
  })

  it('waits until the closed modal is gone', () => {
    const turnState = { isModalOpen: false, lastMovedAt: MOVED_AT }

    expect(canOpenModal(turnState, MOVED_AT + 499)).toBe(false)
    expect(canOpenModal(turnState, MOVED_AT + 500)).toBe(true)
  })

  it('opens a modal after the clock was set back', () => {
    const turnState = { isModalOpen: false, lastMovedAt: MOVED_AT }

    expect(canOpenModal(turnState, MOVED_AT - 60_000)).toBe(true)
  })
})
