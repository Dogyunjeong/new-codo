interface NextRadioIndexOptions {
  key: string
  focusedIndex: number
  optionsCount: number
  /** Set for options in a grid, where up and down move by a whole row */
  optionsPerRow?: number
}

const getArrowKeyStep = (key: string, optionsPerRow: number): number | undefined => {
  switch (key) {
    case 'ArrowRight':
      return 1
    case 'ArrowLeft':
      return -1
    case 'ArrowDown':
      return optionsPerRow
    case 'ArrowUp':
      return -optionsPerRow
    default:
      return undefined
  }
}

/**
 * The option an arrow key moves to, or undefined for any other key. A list goes on
 * from its last option to its first; a grid stops at its edges.
 */
export const getNextRadioIndex = ({
  key,
  focusedIndex,
  optionsCount,
  optionsPerRow,
}: NextRadioIndexOptions): number | undefined => {
  const step = getArrowKeyStep(key, optionsPerRow ?? 1)

  if (step === undefined) {
    return undefined
  }

  const nextIndex = focusedIndex + step

  if (optionsPerRow === undefined) {
    return (nextIndex + optionsCount) % optionsCount
  }

  const isInsideGrid = nextIndex >= 0 && nextIndex < optionsCount

  return isInsideGrid ? nextIndex : focusedIndex
}
