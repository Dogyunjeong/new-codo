import type { ViewStyle } from 'react-native'

interface SystemVersion {
  os: string
  version: string | number | undefined
}

/**
 * iOS 26 made its switch wider, but React Native still keeps the old 51 x 31 free for it, so it
 * would stick out to the right. Other systems keep the size React Native gives them.
 */
export const getMilestoneSwitchSize = ({
  os,
  version,
}: SystemVersion): Pick<ViewStyle, 'width' | 'height'> | undefined => {
  if (os !== 'ios') {
    return undefined
  }

  if (Number.parseInt(String(version), 10) < 26) {
    return undefined
  }

  return { width: 63, height: 28 }
}
