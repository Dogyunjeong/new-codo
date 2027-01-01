import { describe, expect, it } from 'vitest'
import { getMilestoneSwitchSize } from './milestoneSwitchSize'

describe('getMilestoneSwitchSize', () => {
  it('keeps enough room for the wider switch since iOS 26', () => {
    expect(getMilestoneSwitchSize({ os: 'ios', version: '26.0' })).toEqual({ width: 63, height: 28 })
    expect(getMilestoneSwitchSize({ os: 'ios', version: '27.2' })).toEqual({ width: 63, height: 28 })
  })

  it('leaves the size to React Native on older iOS and on other systems', () => {
    expect(getMilestoneSwitchSize({ os: 'ios', version: '18.6' })).toBeUndefined()
    expect(getMilestoneSwitchSize({ os: 'android', version: 36 })).toBeUndefined()
    expect(getMilestoneSwitchSize({ os: 'web', version: undefined })).toBeUndefined()
  })
})
