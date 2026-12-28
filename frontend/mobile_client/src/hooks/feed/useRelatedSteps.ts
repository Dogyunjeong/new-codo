import type { StepDetails } from '@base/shared-types'
import { useCallback, useState } from 'react'
import { PostService } from '../../services/PostService'
import { useLoadTracker } from '../loading/useLoadTracker'

interface RelatedSteps {
  isOpen: boolean
  relatedSteps: StepDetails[]
  isLoading: boolean
  hasFailed: boolean
}

interface RelatedStepsOfOneStep extends RelatedSteps {
  openRelatedSteps: (stepId: string) => void
  reloadRelatedSteps: () => void
  closeRelatedSteps: () => void
}

const CLOSED: RelatedSteps = {
  isOpen: false,
  relatedSteps: [],
  isLoading: false,
  hasFailed: false,
}

/** What the list shows once the load has ended. */
export const loadRelatedSteps = async (
  stepId: string,
): Promise<Pick<RelatedSteps, 'relatedSteps' | 'isLoading' | 'hasFailed'>> => {
  try {
    const relatedSteps = await PostService.getInstance().getStepsInspiredBy(stepId)

    return { relatedSteps, isLoading: false, hasFailed: false }
  } catch {
    return { relatedSteps: [], isLoading: false, hasFailed: true }
  }
}

/** The steps that others wrote after one step, loaded each time their list opens. */
export const useRelatedSteps = (): RelatedStepsOfOneStep => {
  const [state, setState] = useState<RelatedSteps>(CLOSED)
  const [openedStepId, setOpenedStepId] = useState<string | null>(null)
  const loadTracker = useLoadTracker()

  const openRelatedSteps = useCallback(
    async (stepId: string) => {
      const isLatestLoad = loadTracker.startLoad()
      setOpenedStepId(stepId)
      setState({ ...CLOSED, isOpen: true, isLoading: true })

      const loadedSteps = await loadRelatedSteps(stepId)

      if (isLatestLoad()) {
        setState((currentState) => ({ ...currentState, ...loadedSteps }))
      }
    },
    [loadTracker],
  )

  const reloadRelatedSteps = useCallback(() => {
    if (openedStepId) {
      openRelatedSteps(openedStepId)
    }
  }, [openedStepId, openRelatedSteps])

  // The list stays filled while the sheet slides away.
  const closeRelatedSteps = useCallback(
    () => setState((currentState) => ({ ...currentState, isOpen: false })),
    [],
  )

  return { ...state, openRelatedSteps, reloadRelatedSteps, closeRelatedSteps }
}
