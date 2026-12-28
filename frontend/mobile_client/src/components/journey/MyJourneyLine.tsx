import type { OwnJourney } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import {
  getJourneyTraceRingTop,
  JOURNEY_TRACE_RING_ROOM,
  JourneyTrace,
  LineRing,
} from '../line'
import { getMyJourneyTrace } from './getMyJourneyTrace'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneyLineProps {
  journey: OwnJourney
  onAddStepPress: (journeyId: string) => void
}

const RING_SIZE = 32
const RING_TOUCH_SIZE = 44
const RING_TOUCH_MARGIN = (RING_TOUCH_SIZE - RING_SIZE) / 2

/** The latest steps as a short line. The ring at its end adds the next step. */
export const MyJourneyLine: React.FC<MyJourneyLineProps> = ({ journey, onAddStepPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { steps, relatedStepId } = getMyJourneyTrace(journey)
  const addStepLabelKey = journey.lastStep ? 'addStep' : 'addFirstStep'

  return (
    <View style={styles.line}>
      <JourneyTrace steps={steps} relatedStepId={relatedStepId} />
      <Pressable
        testID={myJourneysTestIds.addStepButton(journey.id)}
        accessibilityRole="button"
        accessibilityLabel={t(`journey.myJourneys.${addStepLabelKey}`, { title: journey.title })}
        onPress={() => onAddStepPress(journey.id)}
        style={({ pressed }) => [
          styles.ring,
          { top: getJourneyTraceRingTop(steps) - RING_TOUCH_MARGIN },
          pressed && styles.pressedRing,
        ]}
      >
        <LineRing iconName="plus" />
      </Pressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    line: {
      // Touches beside the ring open the journey.
      pointerEvents: 'box-none',
      minHeight: 28,
      marginTop: theme.spacing.lg,
      paddingRight: JOURNEY_TRACE_RING_ROOM,
    },
    ring: {
      position: 'absolute',
      right: -RING_TOUCH_MARGIN,
      alignItems: 'center',
      justifyContent: 'center',
      width: RING_TOUCH_SIZE,
      height: RING_TOUCH_SIZE,
    },
    pressedRing: {
      opacity: 0.6,
    },
  })
