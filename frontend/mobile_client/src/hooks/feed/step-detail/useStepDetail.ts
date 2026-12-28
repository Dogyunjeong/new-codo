import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { useScreenReturn } from '../useScreenReturn'
import { useStepCreated } from '../useStepCreated'
import { useLoadedStep } from './useLoadedStep'
import { useStepComments } from './useStepComments'

/** The step and its comments. The screen must be keyed by `stepId`, so nothing outlives a step. */
export const useStepDetail = (stepId: string) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { stepState, loadStep, showStepLoading } = useLoadedStep(stepId)
  const { commentsState, loadComments, showCommentsLoading, sendComment, deleteComment } =
    useStepComments(stepId)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    loadStep()
    loadComments()
  }, [loadComments, loadStep])

  /** The step before, the step after and who related to it change on other screens, or with a new step. */
  const reloadStepSilently = useCallback(() => {
    loadStep()
  }, [loadStep])

  useStepCreated(reloadStepSilently)
  useScreenReturn(reloadStepSilently)

  /** Serves both error notices: what is already shown stays while it loads. */
  const retry = async () => {
    showStepLoading()
    showCommentsLoading()
    await Promise.all([loadStep(), loadComments()])
  }

  const loadShownStepAgain = async () => {
    const stepStatus = await loadStep()

    if (stepStatus === 'error') {
      showToast({ message: t('feed.stepDetail.error.title'), variant: 'error' })
      return
    }

    if (stepStatus === 'notFound') {
      return
    }

    const areCommentsLoaded = await loadComments()

    if (!areCommentsLoaded) {
      showToast({ message: t('feed.comments.error.title'), variant: 'error' })
    }
  }

  const refresh = async () => {
    setIsRefreshing(true)
    await loadShownStepAgain()
    setIsRefreshing(false)
  }

  return { stepState, commentsState, isRefreshing, retry, refresh, sendComment, deleteComment }
}

export type StepDetailData = ReturnType<typeof useStepDetail>
