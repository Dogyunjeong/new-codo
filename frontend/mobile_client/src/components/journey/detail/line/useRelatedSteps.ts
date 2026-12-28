import type { StepDetails } from '@base/shared-types'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PostService } from '../../../../services/PostService'
import { getPersonName } from '../../../feed/personNames'
import type { RelatedStepListItem } from '../../../related-steps'
import { getStepShortText } from '../../../step-line/getStepShortText'

/** The steps of the people who related to one step of the journey, for the sheet that lists them */
export const useRelatedSteps = () => {
  const { t } = useTranslation()
  const [openedStepId, setOpenedStepId] = useState<string | null>(null)
  const [steps, setSteps] = useState<StepDetails[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const latestRequestRef = useRef(0)

  const load = useCallback(async (stepId: string) => {
    latestRequestRef.current += 1
    const request = latestRequestRef.current

    setSteps([])
    setHasFailed(false)
    setIsLoading(true)

    try {
      const loadedSteps = await PostService.getInstance().getStepsInspiredBy(stepId)

      if (request !== latestRequestRef.current) {
        return
      }

      setSteps(loadedSteps)
      setIsLoading(false)
    } catch {
      if (request !== latestRequestRef.current) {
        return
      }

      setHasFailed(true)
      setIsLoading(false)
    }
  }, [])

  const open = useCallback(
    (stepId: string) => {
      setOpenedStepId(stepId)
      void load(stepId)
    },
    [load]
  )

  const retry = useCallback(() => {
    if (!openedStepId) {
      return
    }

    void load(openedStepId)
  }, [load, openedStepId])

  const close = useCallback(() => {
    latestRequestRef.current += 1
    setOpenedStepId(null)
  }, [])

  const relatedSteps = useMemo(
    () =>
      steps.map(
        (step): RelatedStepListItem => ({
          stepId: step.id,
          personName: getPersonName(step.author),
          avatarUrl: step.author.avatarUrl,
          date: step.happenedAt,
          excerpt: getStepShortText(
            { text: step.content, hasPhotos: step.photoUrls.length > 0 },
            t
          ),
        })
      ),
    [steps, t]
  )

  return { isVisible: openedStepId !== null, relatedSteps, isLoading, hasFailed, open, retry, close }
}
