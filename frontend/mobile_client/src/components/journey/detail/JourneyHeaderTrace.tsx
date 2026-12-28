import type { StepDetails } from '@base/shared-types'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'
import { getJourneyTraceRingTop, JourneyTrace, LineRing } from '../../line'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyHeaderTraceProps {
  /** The oldest step first. */
  steps: StepDetails[]
  /** Your own journey ends in a ring that adds the next step. */
  onAddStepPress?: () => void
}

/** The whole journey as one short line, above the steps it is made of. */
export const JourneyHeaderTrace: React.FC<JourneyHeaderTraceProps> = ({
  steps,
  onAddStepPress,
}) => {
  const { t } = useTranslation()
  const traceSteps = useMemo(
    () =>
      steps.map(({ id, moment, isMilestone, happenedAt }) => ({
        id,
        moment,
        isMilestone,
        date: happenedAt,
      })),
    [steps]
  )

  if (!onAddStepPress) {
    return <JourneyTrace steps={traceSteps} />
  }

  return (
    <View style={styles.traceBesideRing}>
      <JourneyTrace steps={traceSteps} />
      <Pressable
        testID={journeyTestIds.detail.addStepButton}
        accessibilityRole="button"
        accessibilityLabel={t('journey.detail.addNextStepLabel')}
        onPress={onAddStepPress}
        style={({ pressed }) => [
          styles.ringButton,
          { top: getJourneyTraceRingTop(traceSteps) - RING_BUTTON_PADDING },
          pressed && styles.pressed,
        ]}
      >
        <LineRing iconName="plus" />
      </Pressable>
    </View>
  )
}

/** Makes the 32px ring a 48px touch target. */
const RING_BUTTON_PADDING = 8

const styles = StyleSheet.create({
  // Room for the ring and 2px between it and the end of the line
  traceBesideRing: {
    paddingRight: 34,
  },
  ringButton: {
    position: 'absolute',
    right: -RING_BUTTON_PADDING,
    padding: RING_BUTTON_PADDING,
  },
  pressed: {
    opacity: 0.7,
  },
})
