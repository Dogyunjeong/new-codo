import { describe, expect, it } from 'vitest'
import { createLoadTracker } from './loadTracker'

describe('createLoadTracker', () => {
  it('counts only the newest load, whichever answers first', () => {
    const { startLoad } = createLoadTracker()
    const isFirstLoadLatest = startLoad()
    const isSecondLoadLatest = startLoad()

    expect(isFirstLoadLatest()).toBe(false)
    expect(isSecondLoadLatest()).toBe(true)
  })

  it('outdates a running load without starting another', () => {
    const { startLoad, outdateLoads } = createLoadTracker()
    const isLatestLoad = startLoad()

    outdateLoads()

    expect(isLatestLoad()).toBe(false)
  })

  it('lets a next page belong to the latest load until a new one starts', () => {
    const { startLoad, continueLatestLoad } = createLoadTracker()
    const isFirstPageLatest = startLoad()
    const isNextPageLatest = continueLatestLoad()

    expect(isFirstPageLatest()).toBe(true)
    expect(isNextPageLatest()).toBe(true)

    startLoad()

    expect(isNextPageLatest()).toBe(false)
  })
})
