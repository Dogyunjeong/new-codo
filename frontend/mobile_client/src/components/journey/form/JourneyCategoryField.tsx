import { JOURNEY_CATEGORIES, type JourneyCategory } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyPillRadioGroup } from './JourneyPillRadioGroup'

interface JourneyCategoryFieldProps {
  selectedCategory: JourneyCategory | undefined
  onSelectCategory: (category: JourneyCategory) => void
  isLocked: boolean
}

export const JourneyCategoryField: React.FC<JourneyCategoryFieldProps> = ({
  selectedCategory,
  onSelectCategory,
  isLocked,
}) => {
  const { t } = useTranslation()

  return (
    <JourneyPillRadioGroup
      label={t('journey.form.category.label')}
      options={JOURNEY_CATEGORIES.map((category) => ({
        value: category,
        name: t(`common.categories.${category}`),
        testID: journeyTestIds.form.categoryOption(category),
      }))}
      selectedValue={selectedCategory}
      onSelect={onSelectCategory}
      isLocked={isLocked}
    />
  )
}
