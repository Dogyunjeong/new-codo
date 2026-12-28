/** A gap that needs a certain width, whatever the time in it. */
export interface RoomyGap {
  /** The gap after the date at this index. */
  index: number
  minWidth: number
}

const DAY_IN_MS = 24 * 60 * 60 * 1000

/** Never negative, also when the dates are out of order. */
export const getDaysBetween = (from: Date, to: Date) =>
  Math.max(0, to.getTime() - from.getTime()) / DAY_IN_MS

/**
 * How much room the time between two steps gets. Each doubling of the time adds
 * the same amount: a long break is a calm stretch that leaves room for the
 * other steps, and steps from the same day still stand apart.
 */
const getGapWeight = (from: Date, to: Date) => 1 + Math.log2(1 + getDaysBetween(from, to))

const getSum = (values: number[]) => values.reduce((sum, value) => sum + value, 0)

const shareWidth = (weights: number[], width: number) => {
  const totalWeight = getSum(weights)

  return weights.map((weight) => (width * weight) / totalWeight)
}

const getGapWidths = (weights: number[], width: number, roomyGap: RoomyGap | null) => {
  const widths = shareWidth(weights, width)

  if (!roomyGap || widths[roomyGap.index] >= roomyGap.minWidth) {
    return widths
  }

  // The other gaps share what is left. Their weights stay in the same proportion.
  const { index: roomyIndex, minWidth } = roomyGap
  const otherWeights = weights.map((weight, index) => (index === roomyIndex ? 0 : weight))
  const otherWidths = shareWidth(otherWeights, width - minWidth)

  return otherWidths.map((otherWidth, index) => (index === roomyIndex ? minWidth : otherWidth))
}

/** Spreads the dates, oldest first, from `startX` to `endX`. A single date stays at the start. */
export const getTraceXs = (
  dates: Date[],
  startX: number,
  endX: number,
  roomyGap: RoomyGap | null = null,
): number[] => {
  const weights = dates.slice(1).map((date, index) => getGapWeight(dates[index], date))
  const gapWidths = getGapWidths(weights, endX - startX, roomyGap)

  return dates.map((_, index) => startX + getSum(gapWidths.slice(0, index)))
}
