import type { JourneyLineStep } from '@base/shared-types'
import React from 'react'
import { JourneyCloseFoldRow } from './JourneyCloseFoldRow'
import { JourneyFoldRow } from './JourneyFoldRow'
import { JourneyGapRow } from './JourneyGapRow'
import { JourneyInspiredByRow } from './JourneyInspiredByRow'
import type { JourneyLineReader } from './journeyLineReader'
import type { JourneyLineRow } from './journeyLineRowTypes'
import { JourneyRelatedPeopleRow } from './JourneyRelatedPeopleRow'
import { JourneyStepRow } from './JourneyStepRow'

export interface JourneyLineRowActions {
  openStep: (stepId: string) => void
  openStepMenu: (step: JourneyLineStep) => void
  openRelatedSteps: (stepId: string) => void
  toggleFold: () => void
}

interface JourneyLineRowViewProps {
  row: JourneyLineRow
  reader: JourneyLineReader
  actions: JourneyLineRowActions
}

const JourneyLineRowViewContent: React.FC<JourneyLineRowViewProps> = ({ row, reader, actions }) => {
  switch (row.kind) {
    case 'inspiredBy':
      if (!row.step.inspiredBy) {
        return null
      }

      return (
        <JourneyInspiredByRow
          row={row}
          inspiredBy={row.step.inspiredBy}
          onStepPress={actions.openStep}
        />
      )
    case 'step':
      return (
        <JourneyStepRow
          row={row}
          reader={reader}
          onPress={() => actions.openStep(row.step.id)}
          onMenuPress={() => actions.openStepMenu(row.step)}
        />
      )
    case 'relatedPeople':
      return (
        <JourneyRelatedPeopleRow
          row={row}
          viewerId={reader.viewerId}
          onStepPress={actions.openStep}
          onSeveralPeoplePress={actions.openRelatedSteps}
        />
      )
    case 'gap':
      return <JourneyGapRow row={row} />
    case 'fold':
      return <JourneyFoldRow foldedSteps={row.foldedSteps} onPress={actions.toggleFold} />
    case 'closeFold':
      return <JourneyCloseFoldRow foldedSteps={row.foldedSteps} onPress={actions.toggleFold} />
  }
}

/**
 * Picks the component for one row of the journey's line. Memoized, so an opening menu or sheet
 * doesn't render every row again.
 */
export const JourneyLineRowView = React.memo(JourneyLineRowViewContent)
