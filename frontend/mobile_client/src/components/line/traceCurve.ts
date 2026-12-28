import { roundToTenth } from './roundToTenth'

interface TracePoint {
  x: number
  y: number
}

/** The curve ends at a 24px avatar, 48px from the left edge and 10px below the trace. */
export const TRACE_CURVE_HEIGHT = 72

const AVATAR_CENTER_X = 60
/** Dots further right leave no room to come in from the left of the avatar. */
const LAST_X_LEFT_OF_AVATAR = 24

const getCurveToAvatarSide = (x: number, y: number) =>
  `M${x} ${y} V54 Q${x} 70 ${roundToTenth(x + 16)} 70 H46`

/** Passes between the trace and the words of the row below. */
const getCurveToAvatarTop = (x: number, y: number) =>
  `M${x} ${y} V44 C${x} 50 ${AVATAR_CENTER_X} 50 ${AVATAR_CENTER_X} 56`

/** Another person's curve, from a step's dot down to that person in the row below the trace. */
export const getTraceCurvePath = (dot: TracePoint): string => {
  const x = roundToTenth(dot.x)

  if (x <= LAST_X_LEFT_OF_AVATAR) {
    return getCurveToAvatarSide(x, dot.y)
  }

  return getCurveToAvatarTop(x, dot.y)
}
