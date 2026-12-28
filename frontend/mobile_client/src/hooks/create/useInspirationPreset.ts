import { useEffect, useRef, useState } from 'react'
import type { NewStepInspiration } from '../../components/create/newStepTypes'
import { PostService } from '../../services/PostService'
import { toStepInspiration } from './toStepInspiration'

interface UseInspirationPresetOptions {
  /** The step to load. Nothing happens without it. */
  stepId?: string
  onLoaded: (inspiration: NewStepInspiration) => void
}

interface PresetResult {
  stepId: string
  hasFailed: boolean
}

/** Loads the step that the new step was opened from. */
export const useInspirationPreset = ({ stepId, onLoaded }: UseInspirationPresetOptions) => {
  const [result, setResult] = useState<PresetResult | null>(null)
  const latestOnLoaded = useRef(onLoaded)

  useEffect(() => {
    latestOnLoaded.current = onLoaded
  }, [onLoaded])

  useEffect(() => {
    if (!stepId) {
      return
    }

    let isCurrent = true

    const loadInspiration = async () => {
      // A deleted step gives null; someone's private step throws.
      const step = await PostService.getInstance()
        .getStep(stepId)
        .catch(() => null)

      if (!isCurrent) {
        return
      }

      setResult({ stepId, hasFailed: step === null })

      if (step) {
        latestOnLoaded.current(toStepInspiration(step))
      }
    }

    loadInspiration()

    return () => {
      isCurrent = false
      setResult(null)
    }
  }, [stepId])

  const stepResult = result?.stepId === stepId ? result : null

  return {
    isLoading: Boolean(stepId) && !stepResult,
    hasFailed: stepResult?.hasFailed ?? false,
  }
}
