import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getStepAnswersText } from './getStepAnswersText'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

const priya = { name: 'Priya Nair' }

describe('getStepAnswersText', () => {
  it('names who is with the author before the comments', () => {
    expect(getStepAnswersText({ people: [priya], totalCount: 87, commentsCount: 14 }, t)).toBe(
      'Priya and 86 others are with you, 14 comments',
    )
  })

  it('tells the number to readers of someone else’s step too', () => {
    expect(
      getStepAnswersText(
        { people: [], totalCount: 87, commentsCount: 14, otherAuthorName: 'Emma Chen' },
        t,
      ),
    ).toBe('87 people are with Emma, 14 comments')
  })

  it('leaves out what a step did not get', () => {
    expect(getStepAnswersText({ people: [priya], commentsCount: 0 }, t)).toBe('Priya is with you')
    expect(getStepAnswersText({ people: [], commentsCount: 1 }, t)).toBe('1 comment')
    expect(getStepAnswersText({ people: [] }, t)).toBeNull()
  })
})
