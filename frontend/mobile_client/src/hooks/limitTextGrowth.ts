import type { TextStyle } from 'react-native'

interface TextGrowthLimit {
  /** How many times larger the phone shows text */
  fontScale: number
  maxTextGrowth: number
}

const shrinkText = (style: TextStyle, ratio: number): TextStyle => {
  const { fontSize, lineHeight } = style

  return {
    ...style,
    ...(fontSize !== undefined && { fontSize: fontSize * ratio }),
    ...(lineHeight !== undefined && { lineHeight: lineHeight * ratio }),
  }
}

/**
 * The phone multiplies every text size by its font scale. Past the limit the sizes get smaller by
 * as much as that is too large, so that the text ends up at the limit.
 */
export const limitTextGrowth = <Styles extends object>(
  styles: Styles,
  { fontScale, maxTextGrowth }: TextGrowthLimit,
): Styles => {
  if (fontScale <= maxTextGrowth) {
    return styles
  }

  const ratio = maxTextGrowth / fontScale

  return Object.fromEntries(
    Object.entries(styles).map(([name, style]) => [name, shrinkText(style, ratio)]),
  ) as Styles
}
