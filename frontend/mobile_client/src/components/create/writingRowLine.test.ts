import { describe, expect, it } from 'vitest'
import { getWritingRowLine } from './writingRowLine'

describe('getWritingRowLine', () => {
  it('starts the line at the first step of a journey', () => {
    expect(getWritingRowLine({ hasStepAbove: false, isSharing: false })).toEqual({
      enters: 'none',
      marker: 'hollow',
    })
  })

  it('continues the line from the last step', () => {
    expect(getWritingRowLine({ hasStepAbove: true, isSharing: false })).toEqual({
      enters: 'solid',
      marker: 'hollow',
    })
  })

  it('fills the marker while the step is being shared', () => {
    expect(getWritingRowLine({ hasStepAbove: true, isSharing: true }).marker).toBe('dot')
    expect(getWritingRowLine({ hasStepAbove: false, isSharing: true }).marker).toBe('dot')
  })
})
