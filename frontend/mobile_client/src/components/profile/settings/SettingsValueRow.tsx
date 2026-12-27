import React from 'react'
import { Text, View } from 'react-native'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { createSettingsRowStyles } from './settingsRowStyles'

interface SettingsValueRowProps {
  label: string
  value: string
  testID: string
}

/** Only shows a value; it is not a control. */
export const SettingsValueRow: React.FC<SettingsValueRowProps> = ({ label, value, testID }) => {
  const styles = useThemedStyles(createSettingsRowStyles)

  return (
    <View testID={testID} accessible style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
    </View>
  )
}
