import React, { useMemo } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getDotDashes } from './dottedLine'
import { getJourneyTrace, getJourneyTraceHeight } from './getJourneyTrace'
import type { GetGapLabel, JourneyTraceStep } from './journeyTraceTypes'
import { DOT_SPACING, DOTTED_LINE_WIDTH, LINE_WIDTH } from './lineStrokes'
import { TraceCurveLine } from './TraceCurveLine'
import { useMeasuredSize } from './useMeasuredSize'

export interface JourneyTraceProps {
  /** The oldest step first. */
  steps: JourneyTraceStep[]
  /**
   * Draws another person's curve from this step to a small avatar in the row
   * below, 48px from the left edge and 10px below the trace.
   */
  relatedStepId?: string
  /** Names the time of one long break, such as "7 weeks". Asked only when a break stands out. */
  getGapLabel?: GetGapLabel
}

/** A whole journey as one short line, as wide as its parent. The words around it say the same. */
export const JourneyTrace: React.FC<JourneyTraceProps> = ({
  steps,
  relatedStepId,
  getGapLabel,
}) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const { fontScale } = useWindowDimensions()
  const { width, onLayout } = useMeasuredSize()
  const { linePath, openEndPath, curvePath, gapLabel, dots } = useMemo(
    () => getJourneyTrace(steps, width, { relatedStepId, getGapLabel, fontScale }),
    [steps, width, relatedStepId, getGapLabel, fontScale],
  )
  const height = getJourneyTraceHeight(steps.length)

  const renderTrace = () => (
    <>
      {curvePath && <TraceCurveLine path={curvePath} width={width} />}
      <Svg width={width} height={height}>
        {linePath && (
          <Path d={linePath} fill="none" stroke={colors.primary} strokeWidth={LINE_WIDTH} />
        )}
        {openEndPath && (
          <Path
            d={openEndPath}
            fill="none"
            stroke={colors.primary}
            strokeWidth={DOTTED_LINE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={getDotDashes(DOT_SPACING)}
          />
        )}
        {dots.map(({ x, y, radius }, index) => (
          <Circle key={index} cx={x} cy={y} r={radius} fill={colors.primary} />
        ))}
      </Svg>
      {gapLabel && (
        <Text
          style={[
            styles.gapLabel,
            { left: gapLabel.left, width: gapLabel.width, bottom: gapLabel.bottom },
          ]}
          numberOfLines={1}
        >
          {gapLabel.text}
        </Text>
      )}
    </>
  )

  return (
    <View aria-hidden style={[styles.trace, { height }]} onLayout={onLayout}>
      {width > 0 && renderTrace()}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    trace: {
      alignSelf: 'stretch',
      pointerEvents: 'none',
    },
    gapLabel: {
      ...theme.typography.caption,
      position: 'absolute',
      color: theme.colors.secondaryText,
      textAlign: 'center',
    },
  })
