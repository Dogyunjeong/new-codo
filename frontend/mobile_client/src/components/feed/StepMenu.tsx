import type { StepDetails } from '@base/shared-types'
import React, { useState } from 'react'
import { useStepMenuPanels } from '../../hooks/feed/useStepMenuPanels'
import { BlockPersonDialog } from './BlockPersonDialog'
import { DeleteStepDialog } from './DeleteStepDialog'
import { ReportStepSheet } from './ReportStepSheet'
import { StepMenuSheet } from './StepMenuSheet'

interface StepMenuProps {
  /** The menu is open while there is a step. */
  step: StepDetails | null
  onClose: () => void
  onDeleted?: () => void
  /** For a screen that is about the author and has to close after a block */
  onAuthorBlocked?: () => void
}

/** Keeps the last step, so the menu doesn't go empty while it fades out. */
const useLastStep = (step: StepDetails | null): StepDetails | null => {
  const [lastStep, setLastStep] = useState(step)

  if (step && step !== lastStep) {
    setLastStep(step)
    return step
  }

  return lastStep
}

/**
 * Everything behind a step's three dots, the same on every screen. Lists learn
 * what to remove from `useStepChanges`, not from the callbacks.
 */
export const StepMenu: React.FC<StepMenuProps> = ({
  step,
  onClose,
  onDeleted,
  onAuthorBlocked,
}) => {
  const shownStep = useLastStep(step)
  const { panel, isPanelVisible, openAfterThisPanel, showReported, handlePanelGone } =
    useStepMenuPanels(step !== null)

  if (!shownStep) {
    return null
  }

  const isReported = panel === 'reported'

  return (
    <>
      <StepMenuSheet
        step={shownStep}
        isVisible={isPanelVisible && panel === 'menu'}
        onClose={onClose}
        onGone={handlePanelGone}
        onReportPress={() => openAfterThisPanel('report')}
        onBlockPress={() => openAfterThisPanel('block')}
        onDeletePress={() => openAfterThisPanel('delete')}
      />
      <ReportStepSheet
        step={shownStep}
        isVisible={isPanelVisible && (panel === 'report' || isReported)}
        isReported={isReported}
        onClose={onClose}
        onGone={handlePanelGone}
        onReported={showReported}
        onBlockPress={() => openAfterThisPanel('block')}
      />
      <BlockPersonDialog
        person={shownStep.author}
        isVisible={isPanelVisible && panel === 'block'}
        onClose={onClose}
        onBlocked={onAuthorBlocked}
      />
      <DeleteStepDialog
        step={shownStep}
        isVisible={isPanelVisible && panel === 'delete'}
        onClose={onClose}
        onDeleted={onDeleted}
      />
    </>
  )
}
