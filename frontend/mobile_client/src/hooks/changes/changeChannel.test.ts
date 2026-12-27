import { describe, expect, it, vi } from 'vitest'
import { createChangeChannel } from './changeChannel'

describe('createChangeChannel', () => {
  it('tells every listener about a change', () => {
    const { publish, subscribe } = createChangeChannel<string>()
    const listeners = [vi.fn(), vi.fn()]
    listeners.forEach((listener) => subscribe(listener))

    publish('user-1')

    listeners.forEach((listener) => expect(listener).toHaveBeenCalledExactlyOnceWith('user-1'))
  })

  it('leaves out a listener that stopped', () => {
    const { publish, subscribe } = createChangeChannel<string>()
    const listener = vi.fn()
    const stopListening = subscribe(listener)

    stopListening()
    publish('user-1')

    expect(listener).not.toHaveBeenCalled()
  })
})
