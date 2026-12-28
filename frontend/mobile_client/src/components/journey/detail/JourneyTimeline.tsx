import type { StepDetails } from '@base/shared-types'
import { useRouter } from 'expo-router'
import React, { ReactElement, ReactNode, useState } from 'react'
import type { JourneyDetail } from '../../../hooks/journey/detail/loadJourneyDetail'
import type { JourneyDetailController } from '../../../hooks/journey/detail/useJourneyDetail'
import { useJourneySharing } from '../../../hooks/journey/detail/useJourneySharing'
import { isStepShareable } from '../../cards/isStepShareable'
import { DeleteStepFromJourneyDialog } from './DeleteStepFromJourneyDialog'
import { JourneyStepMenu } from './JourneyStepMenu'
import { JourneySummaryHeader } from './JourneySummaryHeader'
import { JourneyTimelineList } from './JourneyTimelineList'

interface JourneyTimelineProps {
  detail: JourneyDetail
  journeyDetail: JourneyDetailController
  /** Every step in a journey belongs to the journey's owner. */
  areStepsOwn: boolean
  ownerRow: ReactNode
  noStepsNotice: ReactElement
}

/** The journey's summary and steps, with what a person can do with each step. */
export const JourneyTimeline: React.FC<JourneyTimelineProps> = ({
  detail: { journey, steps },
  journeyDetail: { isShareable, isRefreshing, refresh, reload, setStepLiked, setStepSaved, removeStep },
  areStepsOwn,
  ownerRow,
  noStepsNotice,
}) => {
  const router = useRouter()
  const { shareStep } = useJourneySharing(journey)
  // Stays set after the menu closes, for the closing animation and the delete dialog.
  const [menuStepId, setMenuStepId] = useState('')
  const [isMenuVisible, setIsMenuVisible] = useState(false)
  const [isDeleteDialogVisible, setIsDeleteDialogVisible] = useState(false)
  const menuStep = steps.find((step) => step.id === menuStepId)

  const openStep = (step: StepDetails) =>
    router.push({ pathname: '/step/[stepId]', params: { stepId: step.id } })

  const openMenu = (step: StepDetails) => {
    setMenuStepId(step.id)
    setIsMenuVisible(true)
  }

  return (
    <>
      <JourneyTimelineList
        steps={steps}
        summaryHeader={
          <JourneySummaryHeader journey={journey} stepsCount={steps.length} ownerRow={ownerRow} />
        }
        noStepsNotice={noStepsNotice}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        onStepPress={openStep}
        onStepLikePress={(step) => setStepLiked(step.id, !step.isLikedByMe)}
        onStepMorePress={openMenu}
      />
      {menuStep && (
        <JourneyStepMenu
          isVisible={isMenuVisible}
          onClose={() => setIsMenuVisible(false)}
          isStepSaved={menuStep.isSavedByMe}
          onSavePress={() => setStepSaved(menuStep.id, !menuStep.isSavedByMe)}
          onSharePress={
            isShareable && isStepShareable(menuStep) ? () => shareStep(menuStep) : undefined
          }
          onDeletePress={areStepsOwn ? () => setIsDeleteDialogVisible(true) : undefined}
        />
      )}
      {areStepsOwn && (
        <DeleteStepFromJourneyDialog
          isVisible={isDeleteDialogVisible}
          stepId={menuStepId}
          onClose={() => setIsDeleteDialogVisible(false)}
          onDeleted={removeStep}
          onDeleteFailed={reload}
        />
      )}
    </>
  )
}
