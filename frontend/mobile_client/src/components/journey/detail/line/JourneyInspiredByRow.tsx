import type { StepInspiration } from '@base/shared-types'
import React from 'react'
import { InspiredByRow } from '../../../step-line'
import type { InspiredByLineRow } from './journeyLineRowTypes'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyInspiredByRowProps {
  row: InspiredByLineRow
  inspiredBy: StepInspiration
  onStepPress: (stepId: string) => void
}

/** The step of another person that led to the step below it */
export const JourneyInspiredByRow: React.FC<JourneyInspiredByRowProps> = ({
  row,
  inspiredBy,
  onStepPress,
}) => (
  <InspiredByRow
    authorName={inspiredBy.authorDisplayName || inspiredBy.authorUsername}
    authorAvatarUrl={inspiredBy.authorAvatarUrl}
    quote={inspiredBy.excerpt}
    position={row.position}
    isBeforeFirstStep={row.isBeforeFirstStep}
    onPress={() => onStepPress(inspiredBy.stepId)}
    testID={journeyLineTestIds.inspiredBy(row.step.id)}
  />
)
