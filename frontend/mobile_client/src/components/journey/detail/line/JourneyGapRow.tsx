import React from 'react'
import { StyleSheet } from 'react-native'
import { LineRow } from '../../../line'
import { StepGapText } from '../../../step-line'
import type { GapLineRow } from './journeyLineRowTypes'

interface JourneyGapRowProps {
  row: GapLineRow
}

/** The line on its way to the next step, with the time between the two */
export const JourneyGapRow: React.FC<JourneyGapRowProps> = ({ row }) => (
  <LineRow
    position={row.position}
    leaves={row.leaves}
    isDrawnToNext={row.isDrawnToNext}
    style={styles.row}
    contentStyle={styles.content}
  >
    <StepGapText earlierDate={row.earlierDate} laterDate={row.laterDate} />
  </LineRow>
)

const styles = StyleSheet.create({
  // Room for the curve to the next step's side, also when there is no text
  row: {
    minHeight: 40,
  },
  content: {
    paddingTop: 8,
  },
})
