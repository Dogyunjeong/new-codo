import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getWithYouTextOnOtherStep, getWithYouTextOnYourStep } from './withYouText'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

const priya = { name: 'Priya Nair' }
const sam = { name: 'Sam O’Neil' }
const mike = { name: 'Mike Torres' }
const me = { name: 'Jamie Wilson', isMe: true }

describe('getWithYouTextOnYourStep', () => {
  it.each([
    { people: [priya], totalCount: 87, text: 'Priya and 86 others are with you' },
    { people: [priya], totalCount: 2, text: 'Priya and 1 other are with you' },
    { people: [priya, sam], totalCount: 2, text: 'Priya and Sam are with you' },
    { people: [sam], totalCount: 1, text: 'Sam is with you' },
    { people: [], totalCount: 1, text: '1 person is with you' },
    { people: [], totalCount: 5, text: '5 people are with you' },
    // Without a count, the people are everyone.
    { people: [priya, sam, mike], totalCount: undefined, text: 'Priya and 2 others are with you' },
  ])('says "$text"', ({ people, totalCount, text }) => {
    expect(getWithYouTextOnYourStep({ people, totalCount }, t)).toBe(text)
  })

  it('leaves the author out of their own company', () => {
    expect(getWithYouTextOnYourStep({ people: [me, sam], totalCount: 2 }, t)).toBe(
      'Sam is with you',
    )
    expect(getWithYouTextOnYourStep({ people: [me], totalCount: 1 }, t)).toBeNull()
  })

  it('says nothing when there is nobody', () => {
    expect(getWithYouTextOnYourStep({ people: [], totalCount: 0 }, t)).toBeNull()
  })
})

describe('getWithYouTextOnOtherStep', () => {
  it.each([
    { people: [priya, sam, mike], totalCount: 40, text: 'Priya, Sam and others are with Emma' },
    { people: [priya, me], totalCount: 9, text: 'You, Priya and others are with Emma' },
    { people: [priya, sam], totalCount: 2, text: 'Priya and Sam are with Emma' },
    { people: [priya], totalCount: 9, text: 'Priya and others are with Emma' },
    { people: [priya], totalCount: 1, text: 'Priya is with Emma' },
    { people: [me], totalCount: 1, text: 'You’re with Emma' },
    { people: [me], totalCount: 3, text: 'You and others are with Emma' },
  ])('says "$text"', ({ people, totalCount, text }) => {
    expect(
      getWithYouTextOnOtherStep(
        { people, totalCount, authorName: 'Emma Chen', isCountShown: false },
        t,
      ),
    ).toBe(text)
  })

  it('says nothing without names, when it may not tell how many', () => {
    const people = [{ name: ' ' }]

    expect(
      getWithYouTextOnOtherStep(
        { people, totalCount: 9, authorName: 'Emma', isCountShown: false },
        t,
      ),
    ).toBeNull()
  })

  it.each([
    { people: [priya, sam, mike], totalCount: 87, text: 'Priya and 86 others are with Emma' },
    { people: [priya, sam], totalCount: 2, text: 'Priya and Sam are with Emma' },
    { people: [], totalCount: 9, text: '9 people are with Emma' },
  ])('says "$text" when everyone may read the count', ({ people, totalCount, text }) => {
    expect(
      getWithYouTextOnOtherStep({ people, totalCount, authorName: 'Emma', isCountShown: true }, t),
    ).toBe(text)
  })

  it('says nothing when there is nobody', () => {
    expect(
      getWithYouTextOnOtherStep({ people: [], authorName: 'Emma', isCountShown: true }, t),
    ).toBeNull()
  })
})
