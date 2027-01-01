import type { KeyboardEvent } from 'react'
import { Platform, ViewProps } from 'react-native'
import { getNextRadioIndex } from './getNextRadioIndex'

interface RadioGroupKeyboardOptions<Value> {
  /** In the order in which the options are shown */
  values: readonly Value[]
  selectedValue: Value | undefined
  onSelect: (value: Value) => void
  /** Arrow keys call it instead of `onSelect`, for a choice that takes effect at once. */
  onArrowMove?: (value: Value) => void
  isLocked: boolean
  /** Set for options in a grid, where up and down move by a whole row */
  valuesPerRow?: number
}

interface RadioGroupKeyboard<Value> {
  groupProps: ViewProps
  getOptionProps: (value: Value) => Pick<ViewProps, 'tabIndex'>
}

/** One Tab stop for the group; arrows move, and select unless `onArrowMove` is set. Space selects. */
const createWebKeyboard = <Value>({
  values,
  selectedValue,
  onSelect,
  onArrowMove = onSelect,
  isLocked,
  valuesPerRow,
}: RadioGroupKeyboardOptions<Value>): RadioGroupKeyboard<Value> => {
  const isAnySelected = values.some((value) => value === selectedValue)
  const tabStopValue = isAnySelected ? selectedValue : values[0]

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')
    )
    const focusedIndex = options.findIndex((option) => option === event.target)
    const isBrowserShortcut = event.altKey || event.ctrlKey || event.metaKey

    if (isLocked || isBrowserShortcut || focusedIndex === -1) {
      return
    }

    // react-native-web presses only buttons with Space, not radios.
    if (event.key === ' ') {
      event.preventDefault()
      onSelect(values[focusedIndex])
      return
    }

    const nextIndex = getNextRadioIndex({
      key: event.key,
      focusedIndex,
      optionsCount: values.length,
      optionsPerRow: valuesPerRow,
    })

    if (nextIndex === undefined) {
      return
    }

    event.preventDefault()
    options[nextIndex].focus()
    onArrowMove(values[nextIndex])
  }

  return {
    // React Native's types don't know the browser's key events.
    groupProps: { onKeyDown: handleKeyDown } as ViewProps,
    getOptionProps: (value) => ({ tabIndex: value === tabStopValue ? 0 : -1 }),
  }
}

/** On phones every option stays focusable, because there are no arrow keys to reach it. */
const createNativeKeyboard = <Value>(): RadioGroupKeyboard<Value> => ({
  groupProps: {},
  getOptionProps: () => ({}),
})

/** Browsers give arrow keys only to real radio inputs, so the web adds them here. */
export const getRadioGroupKeyboard = <Value>(
  options: RadioGroupKeyboardOptions<Value>
): RadioGroupKeyboard<Value> => {
  if (Platform.OS === 'web') {
    return createWebKeyboard(options)
  }

  return createNativeKeyboard()
}
