import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { getCategoryAndTime } from '../cards/getCategoryAndTime'
import { PersonStepSheetRow } from '../people/PersonStepSheetRow'
import { createTestIds } from './createTestIds'

interface InspirationOptionProps {
  step: StepDetails
  onSelect: (step: StepDetails) => void
}

/** One step in the sheet: who wrote it, about what, when, and how it starts. */
export const InspirationOption: React.FC<InspirationOptionProps> = ({ step, onSelect }) => {
  const { t, i18n } = useTranslation()

  return (
    <PersonStepSheetRow
      testID={createTestIds.inspirationOption(step.id)}
      personName={step.author.displayName}
      avatarUrl={step.author.avatarUrl}
      details={getCategoryAndTime(step, t, i18n.language).join(' • ')}
      source={step.source}
      excerpt={step.content}
      onPress={() => onSelect(step)}
    />
  )
}
