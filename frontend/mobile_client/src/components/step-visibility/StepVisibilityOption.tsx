import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View, ViewProps } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SheetRow } from '../common/SheetRow'

interface StepVisibilityOptionProps extends Pick<ViewProps, 'tabIndex'> {
  iconName: string
  name: string
  explanation: string
  isSelected: boolean
  onPress: () => void
  testID: string
}

/** One audience in the sheet, as a radio button. */
export const StepVisibilityOption: React.FC<StepVisibilityOptionProps> = ({
  iconName,
  name,
  explanation,
  isSelected,
  onPress,
  testID,
  tabIndex,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <SheetRow
      pressedLook="faded"
      testID={testID}
      tabIndex={tabIndex}
      onPress={() => onPress()}
      accessibilityRole="radio"
      accessibilityLabel={t('stepVisibility.options.optionLabel', { name, explanation })}
      aria-checked={isSelected}
    >
      <View style={styles.icon}>
        <FontAwesome6 name={iconName} size={18} color={theme.colors.primaryText} solid />
      </View>
      <View style={styles.texts}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.explanation}>{explanation}</Text>
      </View>
      <View style={styles.tick}>
        {isSelected && (
          <FontAwesome6 name="check" size={16} color={theme.colors.primaryText} solid />
        )}
      </View>
    </SheetRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    icon: {
      width: 24,
      alignItems: 'center',
    },
    texts: {
      flex: 1,
      minWidth: 0,
    },
    name: {
      ...theme.typography.largeBody,
      color: theme.colors.primaryText,
    },
    explanation: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    // Keeps its width without a tick, so the texts wrap the same way in both rows.
    tick: {
      width: 16,
      alignItems: 'center',
    },
  })
