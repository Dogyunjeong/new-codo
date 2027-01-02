import type { CommunityId, JourneySummary } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import {
  EMPTY_JOURNEY_FORM_VALUES,
  getChangedJourneyFields,
  hasChangedJourneyFields,
  JourneyFormValues,
  toJourneyFormValues,
} from './journeyFormValues'

const values: JourneyFormValues = {
  title: 'Spanish',
  description: '',
  category: 'learning',
  isPrivate: false,
}
const inGame: JourneyFormValues = { ...values, community: 'game' }
const withoutCommunity: JourneyFormValues[] = [
  values,
  { ...values, community: undefined },
  { ...values, community: null },
]

const toValuesWithCommunity = (community?: string | null) =>
  toJourneyFormValues({ ...values, community } as JourneySummary)

describe('the community in the form', () => {
  it('is none for a new journey', () => {
    expect(EMPTY_JOURNEY_FORM_VALUES.community).toBeNull()
  })

  it('is the stored one', () => {
    const community: CommunityId = 'language-learning'

    expect(toValuesWithCommunity(community).community).toBe(community)
  })

  it.each([undefined, null, 'closed-community'])('is none when %s is stored', (community) => {
    expect(toValuesWithCommunity(community).community).toBeNull()
  })
})

describe('changes of the community', () => {
  it('has none between missing, undefined and null', () => {
    const areChanged = withoutCommunity.flatMap((savedValues) =>
      withoutCommunity.map((currentValues) => hasChangedJourneyFields(savedValues, currentValues))
    )

    expect(areChanged).not.toContain(true)
  })

  it('leaves it out when only the title of an old journey changes', () => {
    const openedValues = toValuesWithCommunity()

    expect(getChangedJourneyFields(openedValues, { ...openedValues, title: 'French' })).toEqual({
      title: 'French',
    })
  })

  it('has the picked one', () => {
    expect(getChangedJourneyFields(values, inGame)).toEqual({ community: 'game' })
  })

  it('has null when it was cleared', () => {
    const changes = withoutCommunity.map((currentValues) =>
      getChangedJourneyFields(inGame, currentValues)
    )

    expect(changes).toEqual([{ community: null }, { community: null }, { community: null }])
  })
})
