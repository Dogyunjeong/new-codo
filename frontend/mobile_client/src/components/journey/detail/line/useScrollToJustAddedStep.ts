import { useCallback, useEffect, useRef } from 'react'
import type { FlatList } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import type { JourneyLineRow } from './journeyLineRowTypes'

const MIDDLE_OF_SCREEN = 0.5
const RETRY_DELAY_MS = 100
const MAX_RETRIES = 5

/** Brings a step into view once, right after it was added */
export const useScrollToJustAddedStep = (
  rows: JourneyLineRow[],
  justAddedStepId: string | null
) => {
  const listRef = useRef<FlatList<JourneyLineRow>>(null)
  const scrolledToStepIdRef = useRef<string | null>(null)
  const retriesRef = useRef(0)
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isAnimated = !useReducedMotion()

  const justAddedRowIndex = rows.findIndex(
    (row) => row.kind === 'step' && row.step.id === justAddedStepId
  )

  const scrollToRow = useCallback(
    (index: number) => {
      listRef.current?.scrollToIndex({
        index,
        viewPosition: MIDDLE_OF_SCREEN,
        animated: isAnimated,
      })
    },
    [isAnimated]
  )

  useEffect(() => {
    if (justAddedRowIndex === -1 || scrolledToStepIdRef.current === justAddedStepId) {
      return
    }

    scrolledToStepIdRef.current = justAddedStepId
    retriesRef.current = 0
    scrollToRow(justAddedRowIndex)
  }, [justAddedRowIndex, justAddedStepId, scrollToRow])

  useEffect(
    () => () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current)
      }
    },
    []
  )

  // Rows have no known height, so the list can't jump to one it hasn't drawn yet:
  // go near it first, and try again once the rows there are drawn
  const handleScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      if (retriesRef.current >= MAX_RETRIES) {
        return
      }

      retriesRef.current += 1
      listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: false })
      retryTimerRef.current = setTimeout(() => scrollToRow(index), RETRY_DELAY_MS)
    },
    [scrollToRow]
  )

  return { listRef, handleScrollToIndexFailed }
}
