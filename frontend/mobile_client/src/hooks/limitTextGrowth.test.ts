import { describe, expect, it } from 'vitest'
import { limitTextGrowth } from './limitTextGrowth'

const styles = {
  row: { flexDirection: 'row', minHeight: 44 },
  title: { fontSize: 20, lineHeight: 28, color: 'black' },
} as const

describe('limitTextGrowth', () => {
  it('leaves the styles alone up to the limit', () => {
    expect(limitTextGrowth(styles, { fontScale: 2, maxTextGrowth: 2 })).toBe(styles)
  })

  it('makes text end up at the limit when the phone asks for more', () => {
    const { title } = limitTextGrowth(styles, { fontScale: 4, maxTextGrowth: 2 })

    expect(title).toEqual({ fontSize: 10, lineHeight: 14, color: 'black' })
  })

  it('keeps styles without text as they are', () => {
    const { row } = limitTextGrowth(styles, { fontScale: 4, maxTextGrowth: 2 })

    expect(row).toEqual({ flexDirection: 'row', minHeight: 44 })
  })
})
