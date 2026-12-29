import type { JourneyLineStep } from '@base/shared-types'
import React from 'react'
import type { StepActions } from '../../../../hooks/feed/useStepActions'
import { JourneyFoldCard } from './JourneyFoldCard'
import { JourneyStepCard } from './JourneyStepCard'
import type { JourneyStepRow } from './journeyStepRowTypes'

export interface JourneyStepRowActions {
  stepActions: StepActions
  openStepMenu: (step: JourneyLineStep) => void
  openRelatedSteps: (stepId: string) => void
  toggleFold: () => void
}

interface JourneyStepRowViewProps {
  row: JourneyStepRow
  isOwnJourney: boolean
  viewerId?: string
  actions: JourneyStepRowActions
}

const JourneyStepRowViewContent: React.FC<JourneyStepRowViewProps> = ({
  row,
  isOwnJourney,
  viewerId,
  actions,
}) => {
  if (row.kind === 'fold') {
    return (
      <JourneyFoldCard
        foldedStepsCount={row.foldedStepsCount}
        isUnfolded={row.isUnfolded}
        onPress={actions.toggleFold}
      />
    )
  }

  return (
    <JourneyStepCard
      step={row.step}
      isOwnStep={isOwnJourney}
      viewerId={viewerId}
      stepActions={actions.stepActions}
      onMenuPress={actions.openStepMenu}
      onSeveralRelatedPeoplePress={actions.openRelatedSteps}
    />
  )
}

/** Memoized, so an opening menu or sheet doesn't render every card again. */
export const JourneyStepRowView = React.memo(JourneyStepRowViewContent)
