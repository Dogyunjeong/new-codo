import { useEffect } from 'react'
import { useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { LINE_DRAW_EASINGS } from './lineDrawEasings'
import type { LineDrawTiming } from './lineDrawTimings'

/** Runs from 0 to 1 once, when the drawn part appears. */
export const useLineDrawProgress = ({ delayMs, durationMs, pace }: LineDrawTiming) => {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = withDelay(
      delayMs,
      withTiming(1, { duration: durationMs, easing: LINE_DRAW_EASINGS[pace] }),
    )
  }, [progress, delayMs, durationMs, pace])

  return progress
}
