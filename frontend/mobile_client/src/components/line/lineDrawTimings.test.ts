import { describe, expect, it } from 'vitest'
import { getLineDrawTimings } from './lineDrawTimings'

const stillRow = { isDrawnIn: false, isDrawnToNext: false, enters: 'solid' } as const

// The times are those of the animation in mobile_client_designs/purpose/journey.html.
describe('getLineDrawTimings', () => {
  it('draws nothing in when the row is simply there', () => {
    expect(getLineDrawTimings(stillRow)).toEqual({})
  })

  it('first runs from the row above to the new step', () => {
    expect(getLineDrawTimings({ ...stillRow, isDrawnToNext: true })).toEqual({
      exit: { delayMs: 0, durationMs: 280, pace: 'speedingUp' },
    })
  })

  it('then lands the marker and runs on, within 400ms', () => {
    const { entrance, marker, exit } = getLineDrawTimings({ ...stillRow, isDrawnIn: true })

    expect(entrance).toMatchObject({ delayMs: 280, durationMs: 120 })
    expect(exit).toMatchObject({ delayMs: 280, durationMs: 120 })
    expect(marker).toMatchObject({ delayMs: 260, durationMs: 140 })
  })

  it('does not wait for a row above a first step', () => {
    const { marker, exit } = getLineDrawTimings({ ...stillRow, isDrawnIn: true, enters: 'none' })

    expect(marker?.delayMs).toBe(0)
    expect(exit?.delayMs).toBe(0)
  })
})
