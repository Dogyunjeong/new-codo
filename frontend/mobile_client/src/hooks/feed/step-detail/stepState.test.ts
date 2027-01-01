import type { AuthorDetails, StepExcerpt, StepWithNeighbors } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { withLike, withPrivacy } from '../stepValues'
import {
  ApplyStepChange,
  mergeLoadedState,
  StepState,
  withChangedStepAround,
  withoutDeletedStepAround,
  withoutPersonAroundStep,
  withoutStepOf,
} from './stepState'

const priya = { userId: 'priya' } as AuthorDetails
const sam = { userId: 'sam' } as AuthorDetails
const emma = { userId: 'emma' } as AuthorDetails

const makeExcerpt = (stepId: string, author = emma) => ({ stepId, author }) as StepExcerpt

const makeStep = (values: Partial<StepWithNeighbors> = {}) =>
  ({
    id: 'step',
    author: emma,
    commentsCount: 0,
    isLikedByMe: false,
    previousStep: null,
    nextStep: null,
    outcome: { people: [], peopleCount: 0, latestStep: null },
    ...values,
  }) as StepWithNeighbors

const ready = (values?: Partial<StepWithNeighbors>): StepState => ({
  status: 'ready',
  step: makeStep(values),
})

const addComment: ApplyStepChange = (step) => ({ ...step, commentsCount: step.commentsCount + 1 })

describe('mergeLoadedState', () => {
  it('shows the loaded step', () => {
    const loadedState = ready({ nextStep: makeExcerpt('next') })

    expect(mergeLoadedState({ status: 'loading' }, loadedState, [])).toEqual(loadedState)
    expect(mergeLoadedState(ready(), loadedState, [])).toEqual(loadedState)
  })

  it('does not bring back a step that was deleted during the load', () => {
    expect(mergeLoadedState({ status: 'notFound' }, ready(), [])).toEqual({ status: 'notFound' })
  })

  it('keeps the shown step when loading it again fails', () => {
    const shownState = ready({ commentsCount: 2 })

    expect(mergeLoadedState(shownState, { status: 'error' }, [])).toBe(shownState)
  })

  it('shows the failure when there is no step yet', () => {
    expect(mergeLoadedState({ status: 'loading' }, { status: 'error' }, [])).toEqual({
      status: 'error',
    })
  })

  it('closes a shown step that is gone', () => {
    expect(mergeLoadedState(ready(), { status: 'notFound' }, [])).toEqual({ status: 'notFound' })
  })

  it('applies the changes made during the first load', () => {
    expect(
      mergeLoadedState({ status: 'loading' }, ready({ commentsCount: 2 }), [addComment]),
    ).toEqual(ready({ commentsCount: 3 }))
  })

  it('does not count a comment twice, and still takes the new steps around it', () => {
    const shownState = ready({ commentsCount: 3 })
    const loadedState = ready({
      commentsCount: 3,
      previousStep: makeExcerpt('previous'),
      nextStep: makeExcerpt('next'),
      outcome: { people: [sam], peopleCount: 1, latestStep: makeExcerpt('related', sam) },
    })

    expect(mergeLoadedState(shownState, loadedState, [addComment])).toEqual(loadedState)
  })

  it('keeps a person out who was blocked during the load', () => {
    const blockPriya: ApplyStepChange = (step) => withoutPersonAroundStep(step, 'priya')

    const loadedState = ready({
      outcome: { people: [priya, sam], peopleCount: 2, latestStep: null },
    })

    expect(mergeLoadedState(ready(), loadedState, [blockPriya])).toEqual(
      ready({ outcome: { people: [sam], peopleCount: 1, latestStep: null } }),
    )
  })
})

describe('withoutStepOf', () => {
  it('closes the step of a blocked author only', () => {
    const shownState = ready()

    expect(withoutStepOf(shownState, 'emma')).toEqual({ status: 'notFound' })
    expect(withoutStepOf(shownState, 'sam')).toBe(shownState)
  })
})

describe('withoutPersonAroundStep', () => {
  const step = makeStep({
    outcome: { people: [priya, sam], peopleCount: 5, latestStep: makeExcerpt('related', priya) },
  })

  it('takes out the person and their step', () => {
    const { outcome } = withoutPersonAroundStep(step, 'priya')

    expect(outcome).toEqual({ people: [sam], peopleCount: 4, latestStep: null })
  })

  it('keeps the step of somebody else', () => {
    const { outcome } = withoutPersonAroundStep(step, 'sam')

    expect(outcome).toEqual({
      people: [priya],
      peopleCount: 4,
      latestStep: makeExcerpt('related', priya),
    })
  })

  it('changes nothing for a person who is not there', () => {
    expect(withoutPersonAroundStep(step, 'taylor')).toEqual(step)
  })
})

describe('withChangedStepAround', () => {
  const makePublicExcerpt = (stepId: string) => ({ ...makeExcerpt(stepId), isPrivate: false })
  const step = makeStep({
    isPrivate: false,
    previousStep: makePublicExcerpt('previous'),
    nextStep: makePublicExcerpt('next'),
    outcome: { people: [priya], peopleCount: 1, latestStep: makePublicExcerpt('latest') },
  })
  const makePrivate: ApplyStepChange = (changedStep) => withPrivacy(changedStep, true)

  it('hides the step before', () => {
    const changedStep = withChangedStepAround(step, 'previous', makePrivate)

    expect(changedStep.previousStep?.isPrivate).toBe(true)
    expect(changedStep).toEqual({
      ...step,
      previousStep: { ...step.previousStep, isPrivate: true },
    })
  })

  it('hides the step after', () => {
    const changedStep = withChangedStepAround(step, 'next', makePrivate)

    expect(changedStep).toEqual({ ...step, nextStep: { ...step.nextStep, isPrivate: true } })
  })

  it('hides the latest related step', () => {
    const changedStep = withChangedStepAround(step, 'latest', makePrivate)

    expect(changedStep).toEqual({
      ...step,
      outcome: { ...step.outcome, latestStep: { ...step.outcome.latestStep, isPrivate: true } },
    })
  })

  it('shows a step around it to everyone again', () => {
    const hiddenStep = withChangedStepAround(step, 'next', makePrivate)

    expect(
      withChangedStepAround(hiddenStep, 'next', (changedStep) => withPrivacy(changedStep, false)),
    ).toEqual(step)
  })

  it('changes nothing for a like or for a step that is not around it', () => {
    expect(
      withChangedStepAround(step, 'next', (changedStep) => withLike(changedStep, true)),
    ).toEqual(step)
    expect(withChangedStepAround(step, 'elsewhere', makePrivate)).toEqual(step)
  })

  it('keeps the change when the step is loaded again meanwhile', () => {
    const changeNextStep: ApplyStepChange = (shownStep) =>
      withChangedStepAround(shownStep, 'next', makePrivate)
    const shownState: StepState = { status: 'ready', step: changeNextStep(step) }

    expect(mergeLoadedState(shownState, { status: 'ready', step }, [changeNextStep])).toEqual(
      shownState,
    )
  })
})

describe('withoutDeletedStepAround', () => {
  const step = makeStep({
    inspiredBy: { ...makeExcerpt('quoted'), authorUsername: 'emma' },
    previousStep: makeExcerpt('previous'),
    nextStep: makeExcerpt('next'),
    outcome: { people: [priya], peopleCount: 1, latestStep: makeExcerpt('latest', priya) },
  })

  it('takes away the deleted step wherever it is shown', () => {
    expect(withoutDeletedStepAround(step, 'quoted')).toEqual({ ...step, inspiredBy: null })
    expect(withoutDeletedStepAround(step, 'previous')).toEqual({ ...step, previousStep: null })
    expect(withoutDeletedStepAround(step, 'next')).toEqual({ ...step, nextStep: null })
    expect(withoutDeletedStepAround(step, 'latest').outcome.latestStep).toBeNull()
  })

  it('changes nothing for a step that is not around it', () => {
    expect(withoutDeletedStepAround(step, 'elsewhere')).toEqual(step)
  })

  it('does not bring the deleted step back when the step is loaded again meanwhile', () => {
    const deleteNextStep: ApplyStepChange = (shownStep) =>
      withoutDeletedStepAround(shownStep, 'next')
    const shownState: StepState = { status: 'ready', step: deleteNextStep(step) }

    expect(mergeLoadedState(shownState, { status: 'ready', step }, [deleteNextStep])).toEqual(
      shownState,
    )
  })
})
