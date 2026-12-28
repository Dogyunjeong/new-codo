import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getNeighbourStepsText } from './getNeighbourStepsText'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()

const now = new Date(2025, 5, 6, 9, 41)
const june1 = new Date(2025, 5, 1, 12)
const june4 = new Date(2025, 5, 4, 12)

const getText = (steps: { earlierStepDate?: Date; laterStepDate?: Date }) =>
  getNeighbourStepsText(steps, now, i18n.t, 'en')

describe('getNeighbourStepsText', () => {
  it('names the steps on both sides', () => {
    expect(getText({ earlierStepDate: june1, laterStepDate: june4 })).toBe(
      'Between your steps from June 1 and June 4'
    )
  })

  it('names one day once', () => {
    expect(getText({ earlierStepDate: june1, laterStepDate: new Date(2025, 5, 1, 18) })).toBe(
      'Between two of your steps from June 1'
    )
  })

  it('names the only neighbour', () => {
    expect(getText({ earlierStepDate: june1 })).toBe('After your step from June 1')
    expect(getText({ laterStepDate: june4 })).toBe('Before your step from June 4')
  })

  it('adds the year when it is not this year', () => {
    expect(getText({ earlierStepDate: new Date(2024, 11, 30, 12) })).toBe(
      'After your step from December 30, 2024'
    )
  })

  it('is null without other steps', () => {
    expect(getText({})).toBeNull()
  })
})
