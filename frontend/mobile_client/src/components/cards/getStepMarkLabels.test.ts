import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getStepMarkLabels } from './getStepMarkLabels'

const t = ((key: string) => key.split('.').at(-1)) as unknown as TFunction

describe('getStepMarkLabels', () => {
  it('names a milestone before its moment', () => {
    expect(getStepMarkLabels({ isMilestone: true, moment: 'up' }, t)).toEqual([
      'milestone',
      'upMoment',
    ])
  })

  it('names a moment alone', () => {
    expect(getStepMarkLabels({ isMilestone: false, moment: 'down' }, t)).toEqual(['downMoment'])
  })

  it('has nothing for a plain step', () => {
    expect(getStepMarkLabels({ isMilestone: false, moment: null }, t)).toEqual([])
  })
})
