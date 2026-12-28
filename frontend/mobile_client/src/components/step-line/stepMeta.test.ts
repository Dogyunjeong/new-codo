import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getStepMetaParts } from './stepMeta'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

describe('getStepMetaParts', () => {
  it('names the moment before the milestone', () => {
    expect(getStepMetaParts({ moment: 'up', isMilestone: true }, t)).toEqual([
      'Up Moment',
      'Milestone',
    ])
  })

  it('names a first step', () => {
    expect(getStepMetaParts({ moment: 'down', isMilestone: false, isFirstStep: true }, t)).toEqual([
      'First step',
      'Down Moment',
    ])
  })

  it('is empty for a step the author marked with nothing', () => {
    expect(getStepMetaParts({ moment: null, isMilestone: false }, t)).toEqual([])
  })
})
