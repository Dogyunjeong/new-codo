import React from 'react'
import { useTranslation } from 'react-i18next'
import { formatRelativeTime } from '../cards/cardDates'
import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { LoadingState } from '../common/LoadingState'
import { PersonStepSheetRow } from '../people/PersonStepSheetRow'
import type { RelatedStepListItem } from './relatedStepListItem'
import { relatedStepsTestIds } from './relatedStepsTestIds'

interface RelatedStepsListProps {
  relatedSteps: RelatedStepListItem[]
  isLoading: boolean
  hasFailed: boolean
  onRetry: () => void
  onStepPress: (stepId: string) => void
}

export const RelatedStepsList: React.FC<RelatedStepsListProps> = ({
  relatedSteps,
  isLoading,
  hasFailed,
  onRetry,
  onStepPress,
}) => {
  const { t, i18n } = useTranslation()

  if (isLoading) {
    return <LoadingState />
  }

  if (hasFailed) {
    return <ErrorState title={t('relatedSteps.loadFailed')} onRetry={onRetry} />
  }

  // The steps can be gone since the screen behind the sheet was loaded.
  if (relatedSteps.length === 0) {
    return (
      <EmptyState
        iconName="seedling"
        title={t('relatedSteps.empty.title')}
        message={t('relatedSteps.empty.message')}
      />
    )
  }

  return relatedSteps.map(({ stepId, personName, avatarUrl, date, source, excerpt }) => (
    <PersonStepSheetRow
      key={stepId}
      testID={relatedStepsTestIds.step(stepId)}
      personName={personName}
      avatarUrl={avatarUrl}
      details={formatRelativeTime(date, t, i18n.language)}
      source={source}
      excerpt={excerpt}
      onPress={() => onStepPress(stepId)}
      accessibilityHint={t('common.cards.openStepHint')}
    />
  ))
}
