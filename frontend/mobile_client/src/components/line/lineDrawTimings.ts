import type { LineEntrance } from './lineRowTypes'

export interface LineDrawTiming {
  delayMs: number
  durationMs: number
  pace: 'speedingUp' | 'slowingDown'
}

/** The parts of a row that are drawn in. A part without a timing is simply there. */
export interface LineDrawTimings {
  entrance?: LineDrawTiming
  marker?: LineDrawTiming
  exit?: LineDrawTiming
}

interface DrawnRow {
  isDrawnIn: boolean
  isDrawnToNext: boolean
  enters: LineEntrance
}

const RUN_TO_NEXT_MS = 280
const RUN_ON_MS = 120
const MARKER_LANDING_MS = 140
/** The marker starts to land just before the line reaches it. */
const MARKER_HEAD_START_MS = 20

const getNewStepTimings = (enters: LineEntrance): LineDrawTimings => {
  // The line of the row above arrives first. A first step has no row above.
  const startMs = enters === 'none' ? 0 : RUN_TO_NEXT_MS
  const runOn: LineDrawTiming = {
    delayMs: startMs,
    durationMs: RUN_ON_MS,
    pace: 'slowingDown',
  }

  return {
    entrance: runOn,
    marker: {
      delayMs: Math.max(0, startMs - MARKER_HEAD_START_MS),
      durationMs: MARKER_LANDING_MS,
      pace: 'slowingDown',
    },
    exit: runOn,
  }
}

/** The line runs down to the new step, its marker lands, the line runs on. */
export const getLineDrawTimings = ({
  isDrawnIn,
  isDrawnToNext,
  enters,
}: DrawnRow): LineDrawTimings => {
  if (isDrawnIn) {
    return getNewStepTimings(enters)
  }

  if (isDrawnToNext) {
    return { exit: { delayMs: 0, durationMs: RUN_TO_NEXT_MS, pace: 'speedingUp' } }
  }

  return {}
}
