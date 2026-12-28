import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getJourneyFacts } from './getJourneyFacts'

const translateToKeyAndValues = ((key: string, values?: { count: number; date: string }) =>
  values ? `${key}(${values.count}, ${values.date})` : key) as unknown as TFunction

const NOW = new Date(2025, 4, 20, 15)
const shared = { now: NOW, language: 'en-US', t: translateToKeyAndValues }

describe('getJourneyFacts', () => {
  it('counts the steps since the earliest of the first step and the start of the journey', () => {
    const facts = getJourneyFacts({
      ...shared,
      journey: { category: 'career', createdAt: new Date(2025, 4, 14) },
      steps: [{ happenedAt: new Date(2025, 4, 12) }, { happenedAt: new Date(2025, 4, 18) }],
    })

    expect(facts).toBe('common.categories.career • journey.detail.stepsSince(2, May 12, 2025)')
  })

  it('says only that there are no steps yet', () => {
    const facts = getJourneyFacts({
      ...shared,
      journey: { category: 'career', createdAt: new Date(2025, 4, 14) },
      steps: [],
    })

    expect(facts).toBe('journey.detail.noSteps.title')
  })

  it('leaves out the category of a journey that began today and has not got one yet', () => {
    const facts = getJourneyFacts({
      ...shared,
      journey: { category: 'other', createdAt: new Date(2025, 4, 20, 9) },
      steps: [{ happenedAt: new Date(2025, 4, 20, 9) }],
    })

    expect(facts).toBe('journey.detail.beganToday')
  })

  it('names the category of a journey that began today once it has one', () => {
    const facts = getJourneyFacts({
      ...shared,
      journey: { category: 'career', createdAt: new Date(2025, 4, 20, 9) },
      steps: [{ happenedAt: new Date(2025, 4, 20, 9) }],
    })

    expect(facts).toBe('common.categories.career • journey.detail.beganToday')
  })

  it('does not say that a journey with an older first step began today', () => {
    const facts = getJourneyFacts({
      ...shared,
      journey: { category: 'other', createdAt: new Date(2025, 4, 20, 9) },
      steps: [{ happenedAt: new Date(2025, 4, 1) }],
    })

    expect(facts).toBe('common.categories.other • journey.detail.stepsSince(1, May 1, 2025)')
  })
})
