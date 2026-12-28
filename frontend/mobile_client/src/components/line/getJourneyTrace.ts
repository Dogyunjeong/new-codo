import { findLongBreak } from './findLongBreak'
import type { GetGapLabel, JourneyTraceStep } from './journeyTraceTypes'
import type { LinePosition } from './linePositions'
import { getLinePosition } from './linePositions'
import { RING_SIZE } from './lineStrokes'
import { pickTraceSteps } from './pickTraceSteps'
import { roundToTenth } from './roundToTenth'
import { getTraceCurvePath } from './traceCurve'
import type { TraceGapLabelPlace } from './traceGapLabel'
import { getGapLabelPlace, getLabelledGapWidth } from './traceGapLabel'
import type { RoomyGap } from './traceSpacing'
import { getTraceXs } from './traceSpacing'

interface TraceDot {
  x: number
  y: number
  radius: number
}

interface JourneyTraceOptions {
  relatedStepId?: string
  getGapLabel?: GetGapLabel
  /** The text size the reader chose, 1 for the normal size. */
  fontScale?: number
}

interface TraceBreak {
  earlierStep: JourneyTraceStep
  laterStep: JourneyTraceStep
  label: string
}

interface LabelledGap extends RoomyGap {
  text: string
}

interface JourneyTraceDrawing {
  /** Null while there are fewer than two steps to connect. */
  linePath: string | null
  /** The dotted end. Null when the trace is too narrow for one. */
  openEndPath: string | null
  /** Another person's curve. Null when nobody's step is related to a step of this journey. */
  curvePath: string | null
  gapLabel: (TraceGapLabelPlace & { text: string }) | null
  dots: TraceDot[]
}

const TRACE_HEIGHT = 48
const EMPTY_TRACE_HEIGHT = 24
const EMPTY_TRACE_Y = EMPTY_TRACE_HEIGHT / 2

const START_X = 8
/** Leaves room for the dotted end and the ring on top of it. */
const LAST_STEP_TO_EDGE = 48
const LAST_STEP_TO_OPEN_END = 11
const OPEN_END_TO_EDGE = 4

const STEP_RADIUS = 3
const MILESTONE_RADIUS = 5
const MIN_AVERAGE_STEP_SPACING = 12

/** The line lies on its side here, so up is up and down is down. */
const TRACE_Y: Record<LinePosition, number> = {
  right: 12,
  middle: 24,
  left: 36,
}

const getTraceY = ({ moment }: JourneyTraceStep) => TRACE_Y[getLinePosition(moment)]

const getDates = (steps: JourneyTraceStep[]) => steps.map((step) => step.date)

const getCurveBetween = (from: TraceDot, to: TraceDot) => {
  const middleX = roundToTenth((from.x + to.x) / 2)

  return `C${middleX} ${from.y} ${middleX} ${to.y} ${roundToTenth(to.x)} ${to.y}`
}

const getLinePath = (dots: TraceDot[]) => {
  if (dots.length < 2) {
    return null
  }

  const curves = dots.slice(1).map((dot, index) => getCurveBetween(dots[index], dot))

  return [`M${dots[0].x} ${dots[0].y}`, ...curves].join(' ')
}

const getOpenEndPath = (startX: number, y: number, width: number) => {
  const endX = width - OPEN_END_TO_EDGE

  if (startX >= endX) {
    return null
  }

  return `M${roundToTenth(startX)} ${y} H${endX}`
}

/** Looks at every step: between the shown steps alone, left out steps would look like a break. */
const getTraceBreak = (
  steps: JourneyTraceStep[],
  getGapLabel: GetGapLabel | undefined,
): TraceBreak | null => {
  if (!getGapLabel) {
    return null
  }

  const longBreak = findLongBreak(getDates(steps))

  if (!longBreak) {
    return null
  }

  const earlierStep = steps[longBreak.index]
  const laterStep = steps[longBreak.index + 1]

  return { earlierStep, laterStep, label: getGapLabel(earlierStep.date, laterStep.date) }
}

/** Null when there is no break, or no room for its label. */
const getLabelledGap = (
  traceBreak: TraceBreak | null,
  shownSteps: JourneyTraceStep[],
  traceWidth: number,
  fontScale: number,
): LabelledGap | null => {
  if (!traceBreak) {
    return null
  }

  const { earlierStep, label } = traceBreak
  const minWidth = getLabelledGapWidth(label, fontScale, shownSteps.length - 1, traceWidth)

  if (minWidth === null) {
    return null
  }

  return { index: shownSteps.indexOf(earlierStep), minWidth, text: label }
}

const getKeptStepIds = (relatedStepId: string | undefined, traceBreak: TraceBreak | null) =>
  [relatedStepId, traceBreak?.earlierStep.id, traceBreak?.laterStep.id].filter(
    (stepId) => stepId !== undefined,
  )

export const getJourneyTraceHeight = (stepsCount: number) => {
  if (stepsCount === 0) {
    return EMPTY_TRACE_HEIGHT
  }

  return TRACE_HEIGHT
}

/** Room right of the short line for a ring of 32px, and 2px between the two. */
export const JOURNEY_TRACE_RING_ROOM = 34

/**
 * The `top` of a LineRing beside the trace, measured from the top of the trace.
 * It levels the ring with the last step, where the dotted end runs into it.
 */
export const getJourneyTraceRingTop = (steps: JourneyTraceStep[]) => {
  const lastStep = steps[steps.length - 1]
  const endY = lastStep ? getTraceY(lastStep) : EMPTY_TRACE_Y

  return endY - RING_SIZE / 2
}

const getEmptyJourneyTrace = (width: number): JourneyTraceDrawing => ({
  linePath: null,
  openEndPath: getOpenEndPath(START_X, EMPTY_TRACE_Y, width),
  curvePath: null,
  gapLabel: null,
  dots: [],
})

/** The whole journey as one short line that fits `width`. Takes the oldest step first. */
export const getJourneyTrace = (
  steps: JourneyTraceStep[],
  width: number,
  { relatedStepId, getGapLabel, fontScale = 1 }: JourneyTraceOptions = {},
): JourneyTraceDrawing => {
  if (steps.length === 0) {
    return getEmptyJourneyTrace(width)
  }

  const endX = Math.max(START_X, width - LAST_STEP_TO_EDGE)
  const mostSteps = Math.floor((endX - START_X) / MIN_AVERAGE_STEP_SPACING) + 1
  const traceBreak = getTraceBreak(steps, getGapLabel)
  const shownSteps = pickTraceSteps(steps, mostSteps, getKeptStepIds(relatedStepId, traceBreak))
  const labelledGap = getLabelledGap(traceBreak, shownSteps, endX - START_X, fontScale)
  const xs = getTraceXs(getDates(shownSteps), START_X, endX, labelledGap)
  const dots = shownSteps.map((step, index) => ({
    x: xs[index],
    y: getTraceY(step),
    radius: step.isMilestone ? MILESTONE_RADIUS : STEP_RADIUS,
  }))
  const lastDot = dots[dots.length - 1]
  const relatedDot = dots[shownSteps.findIndex((step) => step.id === relatedStepId)]

  return {
    linePath: getLinePath(dots),
    openEndPath: getOpenEndPath(lastDot.x + LAST_STEP_TO_OPEN_END, lastDot.y, width),
    curvePath: relatedDot ? getTraceCurvePath(relatedDot) : null,
    gapLabel: labelledGap && {
      text: labelledGap.text,
      ...getGapLabelPlace(dots[labelledGap.index], dots[labelledGap.index + 1], TRACE_HEIGHT),
    },
    dots,
  }
}
