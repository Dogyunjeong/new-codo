import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getStepSourceLabels } from './getStepSourceLabels'

const translateToKey = ((key: string) => key) as unknown as TFunction

describe('getStepSourceLabels', () => {
  it('names the partner app a step came from', () => {
    expect(getStepSourceLabels('woojoolearn', translateToKey)).toEqual([
      'common.step.source.woojoolearn',
    ])
  })

  it('has nothing for a step shared in Ziririt', () => {
    expect(getStepSourceLabels(undefined, translateToKey)).toEqual([])
  })
})
