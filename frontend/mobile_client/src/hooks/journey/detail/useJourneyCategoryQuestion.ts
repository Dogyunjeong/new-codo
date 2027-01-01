import {
  DEFAULT_JOURNEY_CATEGORY,
  type JourneyCategory,
  type JourneySummary,
} from '@base/shared-types'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { saveJourneyCategory } from './saveJourneyCategory'

interface JourneyCategoryQuestionOptions {
  journey: Pick<JourneySummary, 'id' | 'category'>
  isJustAddedFirstStep: boolean
  onSaved: () => void
}

/** Asks once, after the first step, where a journey without a category belongs. */
export const useJourneyCategoryQuestion = ({
  journey,
  isJustAddedFirstStep,
  onSaved,
}: JourneyCategoryQuestionOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [isClosed, setIsClosed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  // A second tap can come before the next render.
  const isSavingRef = useRef(false)
  const journeyId = journey.id

  const dismiss = useCallback(() => setIsClosed(true), [])

  const saveCategory = useCallback(
    async (category: JourneyCategory) => {
      try {
        await saveJourneyCategory(journeyId, category)
      } catch {
        showToast({ variant: 'error', message: t('journey.detail.categoryQuestion.error') })
        return
      }

      setIsClosed(true)
      onSaved()
    },
    [journeyId, onSaved, showToast, t],
  )

  const chooseCategory = useCallback(
    async (category: JourneyCategory) => {
      if (isSavingRef.current) {
        return
      }

      // The journey already has this one.
      if (category === DEFAULT_JOURNEY_CATEGORY) {
        setIsClosed(true)
        return
      }

      isSavingRef.current = true
      setIsSaving(true)
      await saveCategory(category)
      isSavingRef.current = false
      setIsSaving(false)
    },
    [saveCategory],
  )

  return {
    isAsked:
      isJustAddedFirstStep && !isClosed && journey.category === DEFAULT_JOURNEY_CATEGORY,
    isSaving,
    chooseCategory,
    dismiss,
  }
}
