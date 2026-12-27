import type { ReportReason } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SheetRow } from '../common/SheetRow'
import { feedTestIds } from './feedTestIds'

interface ReportReasonRowProps {
  reason: ReportReason
  isChosen: boolean
  onPress: (reason: ReportReason) => void
}

interface BrowserKeyEvent {
  key: string
  preventDefault: () => void
}

/**
 * In the browser, react-native-web presses a radio button only on Enter, while
 * people expect Space, which would scroll the sheet. Phones have no such keys.
 */
const chooseWithSpaceKey = (choose: () => void) => {
  if (Platform.OS !== 'web') {
    return {}
  }

  return {
    onKeyDown: (event: BrowserKeyEvent) => {
      if (event.key !== ' ') {
        return
      }

      event.preventDefault()
      choose()
    },
  }
}

export const ReportReasonRow: React.FC<ReportReasonRowProps> = ({ reason, isChosen, onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const label = t(`feed.reportStep.reasons.${reason}`)
  const chooseReason = () => onPress(reason)

  return (
    <SheetRow
      pressedLook="highlighted"
      testID={feedTestIds.reportStep.reason(reason)}
      onPress={chooseReason}
      {...chooseWithSpaceKey(chooseReason)}
      accessibilityRole="radio"
      accessibilityLabel={label}
      aria-checked={isChosen}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={styles.mark}>
        {isChosen && (
          <FontAwesome6 name="check" size={16} color={theme.colors.primaryText} solid />
        )}
      </View>
    </SheetRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    label: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
    // Always there, so choosing a reason doesn't move the text.
    mark: {
      width: 16,
      alignItems: 'center',
    },
  })
