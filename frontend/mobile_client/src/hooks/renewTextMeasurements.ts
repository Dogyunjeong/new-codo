import { Platform, TextStyle } from 'react-native'

/** In font size per step of 1 in the phone's font scale. Too little to see. */
const FONT_SIZE_MARK = 0.1

/**
 * React Native on Android remembers how large each text is, and looks it up by the text and its
 * style, without the text size of the phone. After someone changes that size it would find the old
 * measurements and cut the text off. A slightly different font size for each text size of the phone
 * makes it measure again.
 */
export const markFontSizes = <Styles extends object>(styles: Styles, fontScale: number): Styles => {
  const mark = (fontScale - 1) * FONT_SIZE_MARK

  if (mark === 0) {
    return styles
  }

  const markStyle = (style: TextStyle): TextStyle => {
    if (style.fontSize === undefined) {
      return style
    }

    return { ...style, fontSize: style.fontSize + mark }
  }

  return Object.fromEntries(
    Object.entries(styles).map(([name, style]) => [name, markStyle(style)]),
  ) as Styles
}

const keepStyles = <Styles extends object>(styles: Styles): Styles => styles

/** Only Android needs it: iOS measures text again by itself. */
export const renewTextMeasurements = Platform.select({
  android: markFontSizes,
  default: keepStyles,
})
