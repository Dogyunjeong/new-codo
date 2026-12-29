import { Dimensions, Platform, useWindowDimensions } from 'react-native'

const fontScaleAtAppStart = Dimensions.get('window').fontScale

const useFontScaleAtAppStart = (): number => fontScaleAtAppStart

const useCurrentFontScale = (): number => useWindowDimensions().fontScale

/**
 * The text size of the phone that text on screen is laid out with.
 *
 * iOS lays text out again as soon as someone changes the size. React Native on Android reports the
 * new size right away too, but keeps the layout from the start of the app until the next start.
 * Calculating with the reported size could make limited text smaller than normal until then.
 */
export const useDrawnFontScale = Platform.select({
  android: useFontScaleAtAppStart,
  default: useCurrentFontScale,
})
