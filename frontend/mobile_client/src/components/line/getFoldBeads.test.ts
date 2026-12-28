import { describe, expect, it } from 'vitest'
import { getFoldBeads } from './getFoldBeads'

const getRoundedBeads = (stepsCount: number, height: number) => {
  const { radius, ys } = getFoldBeads(stepsCount, height)

  return { radius, ys: ys.map((y) => Math.round(y * 10) / 10) }
}

// The expected beads are copied from the folds in mobile_client_designs/purpose/journey.html.
describe('getFoldBeads', () => {
  it('has the 7 beads of the mockup', () => {
    expect(getRoundedBeads(7, 108)).toEqual({ radius: 3, ys: [18, 30, 42, 54, 66, 78, 90] })
  })

  it('has the 8 beads of the mockup', () => {
    expect(getRoundedBeads(8, 106)).toEqual({
      radius: 3,
      ys: [14, 25.1, 36.3, 47.4, 58.6, 69.7, 80.9, 92],
    })
  })

  it('has the 17 smaller beads of the mockup', () => {
    expect(getRoundedBeads(17, 106)).toEqual({
      radius: 2.25,
      ys: [
        12, 17.1, 22.3, 27.4, 32.5, 37.6, 42.8, 47.9, 53, 58.1, 63.3, 68.4, 73.5, 78.6, 83.8, 88.9,
        94,
      ],
    })
  })

  it('puts a single bead in the middle', () => {
    expect(getFoldBeads(1, 100).ys).toEqual([50])
  })

  it('never lets the beads of many steps touch', () => {
    const { radius, ys } = getFoldBeads(400, 106)

    expect(ys.length).toBeLessThan(400)
    expect(ys[1] - ys[0]).toBeGreaterThan(radius * 2)
    expect(ys[0]).toBeCloseTo(12)
    expect(ys[ys.length - 1]).toBeCloseTo(94)
  })

  it('keeps the bead inside a row that is too low for more', () => {
    expect(getFoldBeads(5, 20).ys).toEqual([10])
  })

  it('has no beads without steps or before the row is measured', () => {
    expect(getFoldBeads(0, 106).ys).toEqual([])
    expect(getFoldBeads(7, 0).ys).toEqual([])
  })
})
