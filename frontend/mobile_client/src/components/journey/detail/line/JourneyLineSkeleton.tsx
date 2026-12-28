import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SkeletonBlock } from '../../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../../common/SkeletonLoadingArea'
import { LineRow } from '../../../line'
import { journeyLineTestIds } from './journeyLineTestIds'

const SKELETON_STEPS = [
  { key: 'first', lineWidths: ['100%', 240] },
  { key: 'second', lineWidths: ['100%', 280, 160] },
  { key: 'last', lineWidths: ['100%', 200] },
] as const

/** Three steps on the line while the journey loads */
export const JourneyLineSkeleton: React.FC = () => (
  <SkeletonLoadingArea testID={journeyLineTestIds.skeleton}>
    {SKELETON_STEPS.map(({ key, lineWidths }) => (
      <LineRow
        key={key}
        position="middle"
        enters={key === 'first' ? 'none' : 'solid'}
        marker="dot"
        style={key === 'last' && styles.lastStep}
        contentStyle={styles.content}
      >
        <SkeletonBlock width={104} height={14} />
        <View style={styles.lines}>
          {lineWidths.map((width) => (
            <SkeletonBlock key={width} width={width} height={16} />
          ))}
        </View>
      </LineRow>
    ))}
  </SkeletonLoadingArea>
)

const styles = StyleSheet.create({
  content: {
    paddingTop: 3,
    paddingBottom: 28,
  },
  lines: {
    gap: 8,
    marginTop: 15,
  },
  // Long enough that the line runs off the screen, since nobody knows yet where it ends
  lastStep: {
    minHeight: 420,
  },
})
