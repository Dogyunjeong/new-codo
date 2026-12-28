import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { blockBrowserBack, listenForBrowserBack } from './browserBackBlocking'

const ENTRY_IDS = ['home', 'settings', 'delete-account']

/** A window whose history moves at once. Like a browser, it calls listeners in the order they were added. */
const createBrowserWindow = () => {
  const events = new EventTarget()
  let entryIndex = ENTRY_IDS.length - 1

  return {
    addEventListener: events.addEventListener.bind(events),
    history: {
      get state() {
        return { id: ENTRY_IDS[entryIndex] }
      },
      go: (delta: number) => {
        if (!ENTRY_IDS[entryIndex + delta]) {
          return
        }

        entryIndex += delta
        events.dispatchEvent(new Event('popstate'))
      },
    },
  }
}

describe('blockBrowserBack', () => {
  const routerListener = vi.fn()
  let unblock = () => {}

  beforeEach(() => {
    routerListener.mockClear()
    vi.stubGlobal('window', createBrowserWindow())
    listenForBrowserBack()
    window.addEventListener('popstate', routerListener)
  })

  afterEach(() => {
    unblock()
    vi.unstubAllGlobals()
  })

  it('leaves going back to the router while nothing is blocked', () => {
    window.history.go(-1)

    expect(window.history.state.id).toBe('settings')
    expect(routerListener).toHaveBeenCalledTimes(1)
  })

  it.each([-1, -2])('returns after going %i entries, unnoticed by the router', (delta) => {
    unblock = blockBrowserBack()

    window.history.go(delta)

    expect(window.history.state.id).toBe('delete-account')
    expect(routerListener).not.toHaveBeenCalled()
  })

  it('blocks every press, not only the first', () => {
    unblock = blockBrowserBack()

    window.history.go(-1)
    window.history.go(-1)

    expect(window.history.state.id).toBe('delete-account')
    expect(routerListener).not.toHaveBeenCalled()
  })

  it('lets the router go back again once it is lifted', () => {
    unblock = blockBrowserBack()
    unblock()

    window.history.go(-1)

    expect(window.history.state.id).toBe('settings')
    expect(routerListener).toHaveBeenCalledTimes(1)
  })
})
