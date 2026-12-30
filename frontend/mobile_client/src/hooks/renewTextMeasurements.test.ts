import { describe, expect, it, vi } from 'vitest'
import { markFontSizes } from './renewTextMeasurements'

vi.mock('react-native', () => ({
  Platform: { select: (options: { default: unknown }) => options.default },
}))

const styles = {
  title: { fontSize: 20, lineHeight: 28 },
  row: { padding: 8 },
}

describe('markFontSizes', () => {
  it('keeps the styles at the normal text size', () => {
    expect(markFontSizes(styles, 1)).toBe(styles)
  })

  it('gives each text size of the phone its own font size, too close to see', () => {
    const fontScales = [0.85, 1, 1.15, 1.3, 1.5, 1.8, 2]
    const fontSizes = fontScales.map((fontScale) => markFontSizes(styles, fontScale).title.fontSize)

    expect(new Set(fontSizes).size).toBe(fontScales.length)
    fontSizes.forEach((fontSize) => expect(Math.abs(fontSize - 20)).toBeLessThan(0.15))
  })

  it('leaves everything else as it is', () => {
    const marked = markFontSizes(styles, 2)

    expect(marked.title.lineHeight).toBe(28)
    expect(marked.row).toEqual({ padding: 8 })
  })
})
