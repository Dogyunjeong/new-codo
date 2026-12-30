import { describe, expect, it } from 'vitest'
import { getScrollOffsetToShowPill } from './getScrollOffsetToShowPill'

const VISIBLE_WIDTH = 400

describe('getScrollOffsetToShowPill', () => {
  it('leaves the row alone when the pill is fully in view', () => {
    const pill = { x: 100, width: 80 }

    expect(
      getScrollOffsetToShowPill({ pill, scrollOffset: 50, visibleWidth: VISIBLE_WIDTH })
    ).toBeNull()
  })

  it('shows a pill that is cut off at the end, with a bit of the next one', () => {
    const pill = { x: 380, width: 80 }

    expect(getScrollOffsetToShowPill({ pill, scrollOffset: 0, visibleWidth: VISIBLE_WIDTH })).toBe(
      100
    )
  })

  it('shows a pill that is cut off at the start', () => {
    const place = { scrollOffset: 150, visibleWidth: VISIBLE_WIDTH }

    expect(getScrollOffsetToShowPill({ pill: { x: 120, width: 80 }, ...place })).toBe(80)
    expect(getScrollOffsetToShowPill({ pill: { x: 16, width: 80 }, ...place })).toBe(0)
  })

  it('shows the start of a pill that is wider than the row', () => {
    const pill = { x: 300, width: 500 }

    expect(getScrollOffsetToShowPill({ pill, scrollOffset: 0, visibleWidth: VISIBLE_WIDTH })).toBe(
      300
    )
  })
})
