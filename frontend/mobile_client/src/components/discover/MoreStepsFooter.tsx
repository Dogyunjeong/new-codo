import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { MoreStepsStatus } from '../../hooks/discover/useCategorySteps'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { discoverTestIds } from './discoverTestIds'
import { StepRowSkeleton } from './StepRowSkeleton'

interface MoreStepsFooterProps {
  status: MoreStepsStatus
  onRetry: () => void
}

/** The end of the steps while the next page loads, or after that failed. */
export const MoreStepsFooter: React.FC<MoreStepsFooterProps> = ({ status, onRetry }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  switch (status) {
    case 'loading':
      return (
        <View testID={discoverTestIds.moreStepsLoading} aria-hidden style={styles.footer}>
          <StepRowSkeleton />
        </View>
      )
    case 'failed':
      return (
        <View style={[styles.footer, styles.retry]}>
          <Button
            testID={discoverTestIds.moreStepsRetryButton}
            title={t('common.actions.tryAgain')}
            variant="outline"
            onPress={onRetry}
          />
        </View>
      )
    case 'idle':
      return null
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    footer: {
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    retry: {
      alignItems: 'center',
      padding: theme.spacing.lg,
    },
  })
