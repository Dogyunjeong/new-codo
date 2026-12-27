import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyAddStepFooterProps {
  onAddStepPress: () => void
}

export const JourneyAddStepFooter: React.FC<JourneyAddStepFooterProps> = ({ onAddStepPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, theme.spacing.xxl) }]}>
      <Button
        testID={journeyTestIds.detail.addStepButton}
        title={t('journey.detail.addStep')}
        iconName="plus"
        size="large"
        fullWidth
        onPress={onAddStepPress}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    footer: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
  })
