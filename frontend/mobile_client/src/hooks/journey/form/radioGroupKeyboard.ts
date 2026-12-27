import type { KeyboardEvent } from 'react'
import { Platform, ViewProps } from 'react-native'

interface RadioGroupKeyboardOptions<Value> {
  /** In the order in which the options are shown */
  values: readonly Value[]
  selectedValue: Value | undefined
  onSelect: (value: Value) => void
  isLocked: boolean
}

interface RadioGroupKeyboard<Value> {
  groupProps: ViewProps
  getOptionProps: (value: Value) => Pick<ViewProps, 'tabIndex'>
}

const ARROW_KEY_STEPS: Partial<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
}

/** One Tab stop for the group; arrows move and select, Space selects. */
const createWebKeyboard = <Value>({
  values,
  selectedValue,
  onSelect,
  isLocked,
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

    const step = ARROW_KEY_STEPS[event.key]

    if (step === undefined) {
      return
    }

    event.preventDefault()
    const nextIndex = (focusedIndex + step + values.length) % values.length
    options[nextIndex].focus()
    onSelect(values[nextIndex])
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
