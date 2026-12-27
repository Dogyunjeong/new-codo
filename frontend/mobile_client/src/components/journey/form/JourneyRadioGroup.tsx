import React, { ReactNode } from 'react'
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { Theme } from '../../../constants/theme'
import { getRadioGroupKeyboard } from '../../../hooks/journey/form/radioGroupKeyboard'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

export interface JourneyRadioOption<Value> {
  value: Value
  accessibilityLabel: string
  testID: string
  content: ReactNode
}

interface JourneyRadioGroupProps<Value> {
  label: string
  options: JourneyRadioOption<Value>[]
  selectedValue: Value | undefined
  onSelect: (value: Value) => void
  isLocked: boolean
  /** Extends the options' touch area above and below them */
  verticalHitSlop?: number
  optionsStyle: StyleProp<ViewStyle>
  optionStyle: StyleProp<ViewStyle>
  selectedOptionStyle: StyleProp<ViewStyle>
}

/** A labelled choice of exactly one option. */
export const JourneyRadioGroup = <Value extends string>({
  label,
  options,
  selectedValue,
  onSelect,
  isLocked,
  verticalHitSlop = 0,
  optionsStyle,
  optionStyle,
  selectedOptionStyle,
}: JourneyRadioGroupProps<Value>) => {
  const styles = useThemedStyles(createStyles)
  const { groupProps, getOptionProps } = getRadioGroupKeyboard({
    values: options.map(({ value }) => value),
    selectedValue,
    onSelect,
    isLocked,
  })

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View
        {...groupProps}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={optionsStyle}
      >
        {options.map(({ value, accessibilityLabel, testID, content }) => {
          const isSelected = value === selectedValue

          return (
            <Pressable
              key={value}
              {...getOptionProps(value)}
              testID={testID}
              onPress={() => onSelect(value)}
              disabled={isLocked}
              hitSlop={{ top: verticalHitSlop, bottom: verticalHitSlop }}
              accessibilityRole="radio"
              accessibilityLabel={accessibilityLabel}
              aria-checked={isSelected}
              aria-disabled={isLocked}
              style={({ pressed }) => [
                optionStyle,
                isSelected && selectedOptionStyle,
                pressed && styles.pressedOption,
              ]}
            >
              {content}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    label: {
      ...theme.typography.button,
      marginBottom: theme.spacing.sm,
      color: theme.colors.primaryText,
    },
    pressedOption: {
      opacity: 0.7,
    },
  })
