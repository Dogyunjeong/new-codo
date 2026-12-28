import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { formatRelativeTime } from '../cards/cardDates'
import { PersonStepSheetRow } from '../people/PersonStepSheetRow'
import { createTestIds } from './createTestIds'

interface InspirationOptionProps {
  step: StepDetails
  onSelect: (step: StepDetails) => void
}

/** One step in the sheet: who wrote it, about what, when, and how it starts. */
export const InspirationOption: React.FC<InspirationOptionProps> = ({ step, onSelect }) => {
  const { t, i18n } = useTranslation()
  const category = step.journey ? t(`common.categories.${step.journey.category}`) : ''
  const details = [category, formatRelativeTime(step.createdAt, t, i18n.language)]
    .filter(Boolean)
    .join(' • ')

  return (
    <PersonStepSheetRow
      testID={createTestIds.inspirationOption(step.id)}
      personName={step.author.displayName}
      avatarUrl={step.author.avatarUrl}
      details={details}
      excerpt={step.content}
      onPress={() => onSelect(step)}
    />
  )
}
