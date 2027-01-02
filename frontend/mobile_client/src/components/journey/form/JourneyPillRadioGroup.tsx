import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { JourneyRadioGroup } from './JourneyRadioGroup'

interface JourneyPillOption<Value> {
  value: Value
  name: string
  testID: string
}

interface JourneyPillRadioGroupProps<Value> {
  label: string
  options: JourneyPillOption<Value>[]
  selectedValue: Value | undefined
  onSelect: (value: Value) => void
  isLocked: boolean
}

/** Looks like the shared Pill, which can be a button or a tab but not a radio. */
export const JourneyPillRadioGroup = <Value extends string>({
  label,
  options,
  selectedValue,
  onSelect,
  isLocked,
}: JourneyPillRadioGroupProps<Value>) => {
  const styles = useThemedStyles(createStyles)

  return (
    <JourneyRadioGroup
      label={label}
      options={options.map(({ value, name, testID }) => ({
        value,
        testID,
        accessibilityLabel: name,
        content: (
          <Text style={[styles.name, value === selectedValue && styles.selectedName]}>{name}</Text>
        ),
      }))}
      selectedValue={selectedValue}
      onSelect={onSelect}
      isLocked={isLocked}
      verticalHitSlop={7}
      optionsStyle={styles.pills}
      optionStyle={styles.pill}
      selectedOptionStyle={styles.selectedPill}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The rows are far enough apart that the 44pt touch areas don't overlap.
    pills: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: theme.spacing.sm,
      rowGap: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
    },
    pill: {
      minHeight: 30,
      justifyContent: 'center',
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    selectedPill: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary,
    },
    name: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    selectedName: {
      color: theme.colors.onPrimary,
    },
  })
