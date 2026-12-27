import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { LoadingState } from '../common/LoadingState'
import { InspirationOption } from './InspirationOption'

interface InspirationResultsProps {
  steps: StepDetails[]
  isLoading: boolean
  hasFailed: boolean
  /** Whether `steps` are search results. Otherwise they are the saved steps. */
  isSearching: boolean
  onRetry: () => void
  onSelect: (step: StepDetails) => void
}

export const InspirationResults: React.FC<InspirationResultsProps> = ({
  steps,
  isLoading,
  hasFailed,
  isSearching,
  onRetry,
  onSelect,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  if (isLoading) {
    return <LoadingState />
  }

  if (hasFailed) {
    return (
      <ErrorState
        title={t('create.inspiration.loadFailed')}
        message={t('create.loadFailedMessage')}
        onRetry={onRetry}
      />
    )
  }

  if (steps.length === 0 && isSearching) {
    return (
      <EmptyState
        iconName="magnifying-glass"
        title={t('create.inspiration.noResults')}
        message={t('create.inspiration.noResultsHint')}
      />
    )
  }

  if (steps.length === 0) {
    return (
      <EmptyState
        iconName="bookmark"
        title={t('create.inspiration.nothingSaved')}
        message={t('create.inspiration.nothingSavedHint')}
      />
    )
  }

  return (
    <View>
      {!isSearching && (
        <Text accessibilityRole="header" style={styles.heading}>
          {t('create.inspiration.saved')}
        </Text>
      )}
      {steps.map((step) => (
        <InspirationOption key={step.id} step={step} onSelect={onSelect} />
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    heading: {
      ...theme.typography.button,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xs,
      color: theme.colors.primaryText,
    },
  })
