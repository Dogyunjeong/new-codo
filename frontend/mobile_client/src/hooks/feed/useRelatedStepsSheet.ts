import type { StepDetails } from '@base/shared-types'
import { useCallback, useState } from 'react'
import { PostService } from '../../services/PostService'
import { useLoadTracker } from '../loading/useLoadTracker'

interface RelatedStepsSheetState {
  isOpen: boolean
  relatedSteps: StepDetails[]
  isLoading: boolean
  hasFailed: boolean
}

interface RelatedStepsSheetControls extends RelatedStepsSheetState {
  openRelatedSteps: (stepId: string) => void
  reloadRelatedSteps: () => void
  closeRelatedSteps: () => void
}

const CLOSED: RelatedStepsSheetState = {
  isOpen: false,
  relatedSteps: [],
  isLoading: false,
  hasFailed: false,
}

/** The steps that others wrote after one step, loaded each time the sheet that lists them opens. */
export const useRelatedStepsSheet = (): RelatedStepsSheetControls => {
  const [state, setState] = useState(CLOSED)
  const [openedStepId, setOpenedStepId] = useState<string | null>(null)
  const loadTracker = useLoadTracker()

  const openRelatedSteps = useCallback(
    async (stepId: string) => {
      const isLatestLoad = loadTracker.startLoad()
      const showLoaded = (loaded: Partial<RelatedStepsSheetState>) => {
        if (isLatestLoad()) {
          setState((currentState) => ({ ...currentState, isLoading: false, ...loaded }))
        }
      }

      setOpenedStepId(stepId)
      setState({ ...CLOSED, isOpen: true, isLoading: true })

      try {
        const relatedSteps = await PostService.getInstance().getStepsInspiredBy(stepId)
        showLoaded({ relatedSteps })
      } catch {
        showLoaded({ hasFailed: true })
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
