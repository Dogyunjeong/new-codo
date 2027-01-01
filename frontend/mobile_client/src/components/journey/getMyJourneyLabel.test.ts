import { describe, expect, it } from 'vitest'
import { englishI18n } from '../../../test_support/englishI18n'
import { getMyJourneyLabel } from './getMyJourneyLabel'

describe('getMyJourneyLabel', () => {
  it('reads everything the top of the card shows', () => {
    const label = getMyJourneyLabel(
      { title: 'Running again', isPrivate: false, activity: 'active', stepsCount: 3 },
      'Last step today',
      englishI18n.t,
    )

    expect(label).toBe('Running again, Active, Last step today')
  })

  it('says that a journey is private', () => {
    const label = getMyJourneyLabel(
      { title: 'Just for me', isPrivate: true, activity: 'ongoing', stepsCount: 0 },
      'No steps yet',
      englishI18n.t,
    )

    expect(label).toBe('Just for me, Only you can see it, No steps yet')
  })
})
