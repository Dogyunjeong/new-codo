import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EMPTY_NEW_STEP_FORM_VALUES,
  type NewStepDraft,
} from '../../components/create/newStepTypes'
import { fillInKeptDraft } from './fillInKeptDraft'
import { keepNewStepDraft, loadNewStepDraft } from './newStepDraftStorage'

const { storedTexts, setItem } = vi.hoisted(() => ({
  storedTexts: new Map<string, string>(),
  setItem: vi.fn(),
}))

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async (key: string) => storedTexts.get(key) ?? null, setItem },
}))
vi.mock('./linkUrl', () => ({ parseLinkUrl: (linkUrl: string) => linkUrl }))

const inspiration = { stepId: 'inspiring-step', authorUsername: 'mina', excerpt: 'Swam a mile.' }
const presetInspiration = { ...inspiration, stepId: 'preset-step' }

const draft: NewStepDraft = {
  stepId: 'step-of-draft',
  journeyId: 'journey-1',
  content: 'Ran five kilometres.',
  photoUris: ['file:///one.jpg'],
  linkUrl: null,
  moment: 'up',
  isMilestone: true,
  inspiration,
  isPrivate: false,
  happenedAt: null,
}

/** A form that was just opened, with an id of its own */
const openedForm = { stepId: 'step-of-form', values: EMPTY_NEW_STEP_FORM_VALUES }

const reopenForm = async () => {
  const { draft: loadedDraft } = await loadNewStepDraft('me')
  return fillInKeptDraft(openedForm, { draft: loadedDraft, hasInspirationPreset: false })
}

describe('the step id of a kept draft', () => {
  beforeEach(() => {
    storedTexts.clear()
    setItem.mockReset()
    setItem.mockImplementation(async (key: string, text: string) => {
      storedTexts.set(key, text)
    })
  })

  it('comes back when the form is opened again', async () => {
    await keepNewStepDraft('me', draft)

    const { stepId, values } = await reopenForm()

    expect(stepId).toBe('step-of-draft')
    expect(values).toMatchObject({ content: draft.content, photoUris: draft.photoUris, inspiration })
    expect(values).not.toHaveProperty('stepId')
    // The draft's journey is only suggested, because it may be gone.
    expect(values.journeyId).toBeNull()
  })

  it('is kept when the photos are too large to store', async () => {
    setItem.mockRejectedValueOnce(new Error('storage is full'))

    await expect(keepNewStepDraft('me', draft)).resolves.toBe('withoutPhotos')

    const { stepId, values } = await reopenForm()
    expect(stepId).toBe('step-of-draft')
    expect(values.photoUris).toEqual([])
  })

  it.each([undefined, null, '', 7])(
    'is the one of the form when the draft holds %s',
    async (storedStepId) => {
      const storedText = JSON.stringify({ ...draft, stepId: storedStepId })
      storedTexts.set('new-step:draft:me', storedText)

      const { stepId, values } = await reopenForm()

      expect(stepId).toBe('step-of-form')
      expect(values.content).toBe(draft.content)
    }
  )

  it('is the one of the form when there is no draft', async () => {
    expect(await reopenForm()).toEqual(openedForm)
  })

  it('comes back too when the form was opened from a step', () => {
    const form = { ...openedForm, values: { ...openedForm.values, inspiration: presetInspiration } }

    const { stepId, values } = fillInKeptDraft(form, { draft, hasInspirationPreset: true })

    expect(stepId).toBe('step-of-draft')
    expect(values.inspiration).toEqual(presetInspiration)
  })
})
