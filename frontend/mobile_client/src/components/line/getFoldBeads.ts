interface BeadSize {
  radius: number
  /** From the end of the row to the middle of the nearest bead. */
  margin: number
  minSpacing: number
}

export interface FoldBeads {
  radius: number
  ys: number[]
}

const MAX_BEAD_SPACING = 12
const LARGE_BEAD: BeadSize = { radius: 3, margin: 14, minSpacing: 8 }
const SMALL_BEAD: BeadSize = { radius: 2.25, margin: 12, minSpacing: 5 }

const getMostBeads = ({ margin, minSpacing }: BeadSize, height: number) =>
  Math.max(1, Math.floor((height - margin * 2) / minSpacing) + 1)

const getBeadSize = (stepsCount: number, height: number) => {
  if (stepsCount <= getMostBeads(LARGE_BEAD, height)) {
    return LARGE_BEAD
  }

  return SMALL_BEAD
}

/**
 * One bead for every folded step, around the middle of the row. Many steps get
 * smaller beads, and more steps than fit get as many beads as the row can hold.
 */
export const getFoldBeads = (stepsCount: number, height: number): FoldBeads => {
  const beadSize = getBeadSize(stepsCount, height)

  if (height <= 0 || stepsCount <= 0) {
    return { radius: beadSize.radius, ys: [] }
  }

  const beadsCount = Math.min(stepsCount, getMostBeads(beadSize, height))
  const spacesCount = Math.max(1, beadsCount - 1)
  const spacing = Math.min(MAX_BEAD_SPACING, (height - beadSize.margin * 2) / spacesCount)
  const firstY = height / 2 - (spacing * (beadsCount - 1)) / 2

  return {
    radius: beadSize.radius,
    ys: Array.from({ length: beadsCount }, (_, index) => firstY + spacing * index),
  }
}
