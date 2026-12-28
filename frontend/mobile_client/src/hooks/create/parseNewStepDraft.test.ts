import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EMPTY_NEW_STEP_FORM_VALUES,
  type NewStepDraft,
} from '../../components/create/newStepTypes'
import { fillInKeptDraft } from './fillInKeptDraft'
import { parseNewStepDraft } from './parseNewStepDraft'

vi.mock('./linkUrl', () => ({ parseLinkUrl: (linkUrl: string) => linkUrl }))

const now = new Date('2025-06-06T09:41:00.000Z')
const june2 = new Date('2025-06-02T12:00:00.000Z')

const draft: NewStepDraft = {
  ...EMPTY_NEW_STEP_FORM_VALUES,
  stepId: 'step-1',
  content: 'Asked for help with the contract.',
}

/** The draft as it comes back from the phone, with some stored fields replaced */
const parseStoredDraft = (storedFields: Record<string, unknown>) =>
  parseNewStepDraft(JSON.stringify({ ...draft, ...storedFields }))

beforeEach(() => {
  vi.useFakeTimers({ now })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the audience of a kept draft', () => {
  it.each([true, false])('comes back when isPrivate is %s', (isPrivate) => {
    expect(parseStoredDraft({ isPrivate })?.isPrivate).toBe(isPrivate)
  })

  it('is everyone in a draft from before the choice existed', () => {
    expect(parseStoredDraft({ isPrivate: undefined })?.isPrivate).toBe(false)
  })

  it.each([null, '', 'false', 'everyone', 0, 1, {}, []])(
    'is only the author when it is stored as %j',
    (isPrivate) => {
      expect(parseStoredDraft({ isPrivate })).toMatchObject({
        isPrivate: true,
        content: draft.content,
      })
    }
  )
})

describe('the date of a kept draft', () => {
  it('comes back as a date', () => {
    expect(parseStoredDraft({ happenedAt: june2 })?.happenedAt).toEqual(june2)
  })

  it('is today in a draft without one', () => {
    expect(parseStoredDraft({ happenedAt: undefined })?.happenedAt).toBeNull()
    expect(parseStoredDraft({ happenedAt: null })?.happenedAt).toBeNull()
  })

  it.each(['', 'yesterday', '7', '2025-02-31T12:00:00.000Z', 1748865600000, {}, true])(
    'is today when it is stored as %j',
    (happenedAt) => {
      expect(parseStoredDraft({ happenedAt })).toMatchObject({
        happenedAt: null,
        content: draft.content,
      })
    }
  )

  it('is today when the stored date is in the future', () => {
    const inOneMinute = new Date(now.getTime() + 60 * 1000)

    expect(parseStoredDraft({ happenedAt: inOneMinute })?.happenedAt).toBeNull()
    expect(parseStoredDraft({ happenedAt: now })?.happenedAt).toEqual(now)
  })
})

describe('the inspiration of a kept draft', () => {
  const inspiration = { stepId: 'step-2', authorUsername: 'mina', excerpt: 'Swam a mile.' }

  it.each(['up', 'down', null])('comes back with its moment %j', (moment) => {
    expect(parseStoredDraft({ inspiration: { ...inspiration, moment } })?.inspiration).toEqual({
      ...inspiration,
      moment,
    })
  })

  it.each([undefined, 'sideways', 1])('has no moment when it is stored as %j', (moment) => {
    expect(parseStoredDraft({ inspiration: { ...inspiration, moment } })?.inspiration).toEqual({
      ...inspiration,
      moment: null,
    })
  })

  it('comes back with the name of its author', () => {
    const namedInspiration = { ...inspiration, authorDisplayName: 'Mina Park' }

    expect(parseStoredDraft({ inspiration: namedInspiration })?.inspiration).toMatchObject(
      namedInspiration
    )
  })

  it.each([undefined, '', 1])('has no name when it is stored as %j', (authorDisplayName) => {
    const storedInspiration = { ...inspiration, authorDisplayName }

    expect(parseStoredDraft({ inspiration: storedInspiration })?.inspiration).toMatchObject({
      authorUsername: 'mina',
      authorDisplayName: undefined,
    })
  })
})

it('fills the audience and the date into the form', () => {
  const { values } = fillInKeptDraft(
    { stepId: 'step-of-form', values: EMPTY_NEW_STEP_FORM_VALUES },
    {
      draft: parseStoredDraft({ isPrivate: true, happenedAt: june2 }),
      hasInspirationPreset: false,
    }
  )

  expect(values).toMatchObject({ isPrivate: true, happenedAt: june2 })
})
