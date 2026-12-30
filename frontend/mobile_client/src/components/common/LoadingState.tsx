import React from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createCenteredStateStyles } from './centeredStateStyles'

/** A spinner in the middle of the free space. */
export const LoadingState: React.FC = () => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createCenteredStateStyles)

  return (
    <View
      testID={testIds.common.loadingIndicator}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.container}
    >
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  )
}
