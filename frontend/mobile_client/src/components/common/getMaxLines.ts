/** Larger text gets more lines, so that about as many words show as at the normal size. */
export const getMaxLines = (maxLinesAtNormalSize: number, textGrowth: number): number =>
  Math.max(maxLinesAtNormalSize, Math.ceil(maxLinesAtNormalSize * textGrowth))
