import type { StepWithOutcome } from '@base/shared-types'
import React, { ReactElement, useCallback, useState } from 'react'
import type { JourneyDetail } from '../../../hooks/journey/detail/loadJourneyDetail'
import type { JourneyDetailController } from '../../../hooks/journey/detail/useJourneyDetail'
import { useJourneySharing } from '../../../hooks/journey/detail/useJourneySharing'
import { isStepShareable } from '../../cards/isStepShareable'
import { StepVisibilitySheet } from '../../step-visibility/StepVisibilitySheet'
import { DeleteStepFromJourneyDialog } from './DeleteStepFromJourneyDialog'
import { JourneyStepMenu } from './JourneyStepMenu'
import { JourneySteps } from './steps/JourneySteps'

type StepMenuPart = 'menu' | 'audienceSheet' | 'deleteDialog'

interface JourneyStepsWithMenuProps {
  detail: JourneyDetail
  journeyDetail: JourneyDetailController
  isOwnJourney: boolean
  header: ReactElement
  footer?: ReactElement
}

/** The journey's steps, with the ⋮ menu of a step and the sheet and dialog it leads to. */
export const JourneyStepsWithMenu: React.FC<JourneyStepsWithMenuProps> = ({
  detail,
  journeyDetail,
  isOwnJourney,
  header,
  footer,
}) => {
  const { journey, steps } = detail
  const { shareStep } = useJourneySharing(journey)
  // Stays set after the menu closed: the sheet and the dialog after it are about this step.
  const [menuStepId, setMenuStepId] = useState('')
  // One at a time: a part whose step disappeared can't open again next to another step's menu.
  const [openPart, setOpenPart] = useState<StepMenuPart | null>(null)
  const menuStep = steps.find((step) => step.id === menuStepId)
  const canChooseAudience = isOwnJourney && !journey.isPrivate

  // Stable, so the cards don't render again when a part opens or closes
  const openStepMenu = useCallback((step: StepWithOutcome) => {
    setMenuStepId(step.id)
    setOpenPart('menu')
  }, [])
  const closeOpenPart = () => setOpenPart(null)

  return (
    <>
      <JourneySteps
        journeyDetail={journeyDetail}
        detail={detail}
        isOwnJourney={isOwnJourney}
        header={header}
        footer={footer}
        onStepMenuPress={openStepMenu}
      />
      {menuStep && (
        <JourneyStepMenu
          isVisible={openPart === 'menu'}
          onClose={closeOpenPart}
          isStepSaved={menuStep.isSavedByMe}
          onSavePress={() => journeyDetail.setStepSaved(menuStep.id, !menuStep.isSavedByMe)}
          onSharePress={
            journeyDetail.isShareable && isStepShareable(menuStep)
              ? () => shareStep(menuStep)
              : undefined
          }
          onAudiencePress={canChooseAudience ? () => setOpenPart('audienceSheet') : undefined}
          onDeletePress={isOwnJourney ? () => setOpenPart('deleteDialog') : undefined}
        />
      )}
      {menuStep && canChooseAudience && (
        <StepVisibilitySheet
          isVisible={openPart === 'audienceSheet'}
          isPrivate={menuStep.isPrivate}
          onChangeIsPrivate={(isPrivate) => journeyDetail.setStepPrivate(menuStep.id, isPrivate)}
          onClose={closeOpenPart}
        />
      )}
      {isOwnJourney && (
        // Not tied to `menuStep`: it still closes while the deleted step is already gone.
        <DeleteStepFromJourneyDialog
          isVisible={openPart === 'deleteDialog'}
          stepId={menuStepId}
          onClose={closeOpenPart}
          onDeleted={journeyDetail.removeStep}
          onDeleteFailed={journeyDetail.reload}
        />
      )}
    </>
  )
}
