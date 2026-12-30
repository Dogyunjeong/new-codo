import { describe, expect, it } from 'vitest'
import { getJourneySince } from './getJourneySince'

const journey = { createdAt: new Date('2026-03-10') }

describe('getJourneySince', () => {
  it('is the day the journey was made when it has no steps', () => {
    expect(getJourneySince(journey, [])).toEqual(new Date('2026-03-10'))
  })

  it('is the day the journey was made when every step is later', () => {
    expect(getJourneySince(journey, [{ happenedAt: new Date('2026-03-12') }])).toEqual(
      new Date('2026-03-10'),
    )
  })

  it('is the day of the earliest step when that is older', () => {
    const steps = [{ happenedAt: new Date('2024-05-01') }, { happenedAt: new Date('2026-04-01') }]

    expect(getJourneySince(journey, steps)).toEqual(new Date('2024-05-01'))
  })
})
