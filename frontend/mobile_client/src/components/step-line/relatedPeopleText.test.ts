import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getRelatedPeopleText } from './relatedPeopleText'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

const sam = { name: 'Sam O’Neil' }
const priya = { name: 'Priya Nair' }
const me = { name: 'Jamie Wilson', isMe: true }

describe('getRelatedPeopleText', () => {
  it.each([
    { people: [sam], totalCount: 1, text: 'Sam O’Neil related to this step' },
    { people: [me], totalCount: 1, text: 'You related to this step' },
    { people: [sam, priya], totalCount: 2, text: 'Sam and Priya related to this step' },
    { people: [sam, me, priya], totalCount: 3, text: 'You and 2 others related to this step' },
    { people: [sam], totalCount: 2, text: 'Sam and 1 other related to this step' },
  ])('says "$text"', ({ people, totalCount, text }) => {
    expect(getRelatedPeopleText({ people, totalCount, relatedStep: 'thisStep' }, t, 'en')).toBe(
      text,
    )
  })

  it('says "it" for a step that was named just before', () => {
    expect(getRelatedPeopleText({ people: [sam, priya], relatedStep: 'it' }, t, 'en')).toBe(
      'Sam and Priya related to it',
    )
  })

  it('names a step of the reader by its day, with the year when it is not this one', () => {
    const thisYear = new Date().getFullYear()
    const getText = (yourStepDate: Date) =>
      getRelatedPeopleText({ people: [sam], relatedStep: { yourStepDate } }, t, 'en')

    expect(getText(new Date(thisYear, 4, 12))).toBe('Sam O’Neil related to your May 12 step')
    expect(getText(new Date(2020, 4, 12))).toBe('Sam O’Neil related to your May 12, 2020 step')
  })

  it('says nothing without a name', () => {
    expect(
      getRelatedPeopleText({ people: [], totalCount: 3, relatedStep: 'it' }, t, 'en'),
    ).toBeNull()
  })
})
