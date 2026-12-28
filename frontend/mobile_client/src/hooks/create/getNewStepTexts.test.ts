import type { TFunction } from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getNewStepTexts } from './getNewStepTexts'

const t = ((key: string) => key) as unknown as TFunction

const now = new Date('2025-06-06T09:41:00.000Z')
const yesterday = new Date('2025-06-05T09:41:00.000Z')
const lastYear = new Date('2024-06-06T09:41:00.000Z')

const inspiration = { stepId: 'step-2', authorUsername: 'mina', excerpt: 'Swam a mile.' }

const nextStep = {
  isFirstStep: false,
  isSavedPrivately: false,
  inspiration: null,
  lastStepAt: yesterday,
}
const firstStep = { ...nextStep, isFirstStep: true, lastStepAt: null }

beforeEach(() => {
  vi.useFakeTimers({ now })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the title', () => {
  it('names the first step of a journey', () => {
    expect(getNewStepTexts(firstStep, t).screenTitle).toBe('create.openLine.firstStepScreenTitle')
    expect(getNewStepTexts(nextStep, t).screenTitle).toBe('create.openLine.screenTitle')
  })
})

describe('the question', () => {
  it('asks what came after the last step', () => {
    expect(getNewStepTexts(nextStep, t).question).toBe('common.stepLine.nextStepPrompt.next')
    expect(getNewStepTexts({ ...nextStep, lastStepAt: lastYear }, t).question).toBe(
      'common.stepLine.nextStepPrompt.since'
    )
  })

  it('asks where a journey without steps starts', () => {
    expect(getNewStepTexts(firstStep, t).question).toBe('create.openLine.firstStepQuestion')
  })

  it.each([nextStep, firstStep])('asks about the inspiration before anything else', (situation) => {
    expect(getNewStepTexts({ ...situation, inspiration }, t).question).toBe(
      'create.openLine.inspiredQuestion'
    )
  })

  it('does not ask what someone did with a Down Moment', () => {
    const downMoment = { ...inspiration, moment: 'down' as const }

    expect(getNewStepTexts({ ...nextStep, inspiration: downMoment }, t).question).toBe(
      'create.openLine.inspiredByDownMomentQuestion'
    )
  })
})

describe('the share button', () => {
  it('shares a public step', () => {
    expect(getNewStepTexts(nextStep, t)).toMatchObject({
      shareLabel: 'create.share',
      sharingLabel: 'create.sharing',
      shareFailedMessage: 'create.openLine.shareFailed',
    })
  })

  it('saves a step only the author can see', () => {
    expect(getNewStepTexts({ ...nextStep, isSavedPrivately: true }, t)).toMatchObject({
      shareLabel: 'create.openLine.privateStep.save',
      sharingLabel: 'create.openLine.privateStep.saving',
      shareFailedMessage: 'create.openLine.privateStep.saveFailed',
    })
  })
})
