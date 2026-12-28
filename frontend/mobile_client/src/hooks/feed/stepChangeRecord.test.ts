import { describe, expect, it } from 'vitest'
import { createStepChangeRecord } from './stepChangeRecord'
import type { StepChange } from './stepChanges'

const updated: StepChange = { type: 'updated', stepId: '1', applyChange: (step) => step }
const deleted: StepChange = { type: 'deleted', stepId: '2' }
const authorBlocked: StepChange = { type: 'authorBlocked', userId: 'alex', username: 'alex' }

describe('createStepChangeRecord', () => {
  it('gives every kind of change made since the load started, in order', () => {
    const stepChangeRecord = createStepChangeRecord()
    const getChangesDuringLoad = stepChangeRecord.trackChanges()

    stepChangeRecord.addChange(updated)
    stepChangeRecord.addChange(deleted)
    stepChangeRecord.addChange(authorBlocked)

    expect(getChangesDuringLoad()).toEqual([updated, deleted, authorBlocked])
  })

  it('leaves out changes from before the load', () => {
    const stepChangeRecord = createStepChangeRecord()
    stepChangeRecord.addChange(updated)
    const getChangesDuringLoad = stepChangeRecord.trackChanges()

    expect(getChangesDuringLoad()).toEqual([])
  })
})
