import React, { PropsWithChildren } from 'react'
import { View } from 'react-native'
import { FoldBeads } from './FoldBeads'
import type { LinePosition } from './linePositions'
import { LineRow } from './LineRow'

export interface LineFoldProps extends PropsWithChildren {
  position: LinePosition
  stepsCount: number
}

/** A row that stands for several folded steps, each a bead on the line. */
export const LineFold: React.FC<LineFoldProps> = ({ position, stepsCount, children }) => (
  <View>
    <LineRow position={position}>{children}</LineRow>
    <FoldBeads position={position} stepsCount={stepsCount} />
  </View>
)
