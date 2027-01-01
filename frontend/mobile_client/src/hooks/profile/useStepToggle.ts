import { useState } from 'react'
import { SaveGuard } from './saveGuard'

interface UseStepToggleOptions {
  saveGuard: SaveGuard
  showOnStep: (stepId: string, isOn: boolean) => void
  saveOnServer: (stepId: string, isOn: boolean) => Promise<void>
  onSaveRefused: (refusedIsOn: boolean) => void
}

/**
 * An on/off control of a step, such as the heart. It changes at once and changes
 * back when saving fails. Taps during a save wait for it, so two requests for
 * one step can't overtake each other.
 */
export const useStepToggle = ({
  saveGuard,
  showOnStep,
  saveOnServer,
  onSaveRefused,
}: UseStepToggleOptions) => {
  /** What the person tapped last, for each step that is being saved */
  const [wantedByStepId] = useState(() => new Map<string, boolean>())

  const saveUntilLastTap = async (stepId: string, savedIsOn: boolean): Promise<void> => {
    const wantedIsOn = wantedByStepId.get(stepId) ?? savedIsOn

    if (wantedIsOn === savedIsOn) {
      return
    }

    try {
      await saveOnServer(stepId, wantedIsOn)
    } catch {
      const isRefusedStateStillWanted = wantedByStepId.get(stepId) !== savedIsOn
      showOnStep(stepId, savedIsOn)

      if (isRefusedStateStillWanted) {
        onSaveRefused(wantedIsOn)
      }

      return
    }

    await saveUntilLastTap(stepId, wantedIsOn)
  }

  return (stepId: string, isOn: boolean) => {
    const isSaveRunning = wantedByStepId.has(stepId)

    wantedByStepId.set(stepId, isOn)
    showOnStep(stepId, isOn)

    if (isSaveRunning) {
      return
    }

    saveGuard.trackSave(
      saveUntilLastTap(stepId, !isOn).finally(() => wantedByStepId.delete(stepId)),
    )
  }
}
