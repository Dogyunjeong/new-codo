import type { StepDetails } from '@base/shared-types'

export interface JourneyTraceStep extends Pick<StepDetails, 'id' | 'moment' | 'isMilestone'> {
  date: Date
}

export type GetGapLabel = (earlierDate: Date, laterDate: Date) => string
