import { describe, expect, it, vi } from 'vitest'
import { getRadioGroupKeyboard } from './radioGroupKeyboard'

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }))

const values = ['everyone', 'onlyYou'] as const
type Value = (typeof values)[number]

/** Presses a key while the first option has the focus. */
const pressKey = (
  key: string,
  callbacks: { onSelect: (value: Value) => void; onArrowMove?: (value: Value) => void }
) => {
  const options = values.map(() => ({ focus: vi.fn() }))
  const { groupProps } = getRadioGroupKeyboard({
    values,
    selectedValue: 'everyone',
    isLocked: false,
    ...callbacks,
  })
  const { onKeyDown } = groupProps as unknown as { onKeyDown: (event: unknown) => void }

  onKeyDown({
    key,
    target: options[0],
    currentTarget: { querySelectorAll: () => options },
    preventDefault: vi.fn(),
  })

  return options
}

describe('getRadioGroupKeyboard in a browser', () => {
  it('selects with the arrow keys', () => {
    const onSelect = vi.fn()
    const options = pressKey('ArrowDown', { onSelect })

    expect(options[1].focus).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith('onlyYou')
  })

  it('only moves with the arrow keys when a choice takes effect at once', () => {
    const onSelect = vi.fn()
    const onArrowMove = vi.fn()
    const options = pressKey('ArrowDown', { onSelect, onArrowMove })

    expect(options[1].focus).toHaveBeenCalledTimes(1)
    expect(onArrowMove).toHaveBeenCalledWith('onlyYou')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('selects the focused option with Space', () => {
    const onSelect = vi.fn()
    const onArrowMove = vi.fn()
    pressKey(' ', { onSelect, onArrowMove })

    expect(onSelect).toHaveBeenCalledWith('everyone')
    expect(onArrowMove).not.toHaveBeenCalled()
  })
})
