import { useCallback, useEffect, useRef, useState } from 'react'
import type { LayoutChangeEvent, ScrollView } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'

interface PillPosition {
  x: number
  width: number
}

/**
 * Scrolls a sideways row until the selected pill is in its middle, or as close as it gets.
 * Home's row, with `useScrollToActivePill`, moves only when the pill is not fully in view.
 */
export const useScrollSelectedPillToMiddle = <PillId extends string>(selectedPillId: PillId) => {
  const scrollViewRef = useRef<ScrollView>(null)
  const isReducedMotion = useReducedMotion()
  const [rowWidth, setRowWidth] = useState(0)
  const [pillPositions, setPillPositions] = useState<Partial<Record<PillId, PillPosition>>>({})
  const selectedPill = pillPositions[selectedPillId]
  const selectedPillCenter = selectedPill && selectedPill.x + selectedPill.width / 2

  useEffect(() => {
    if (rowWidth === 0 || selectedPillCenter === undefined) {
      return
    }

    scrollViewRef.current?.scrollTo({
      x: Math.max(0, selectedPillCenter - rowWidth / 2),
      animated: !isReducedMotion,
    })
  }, [isReducedMotion, rowWidth, selectedPillCenter])

  const onRowLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => setRowWidth(nativeEvent.layout.width),
    [],
  )

  const onPillLayout = useCallback((pillId: PillId, { nativeEvent }: LayoutChangeEvent) => {
    const { x, width } = nativeEvent.layout
    setPillPositions((previousPositions) => ({ ...previousPositions, [pillId]: { x, width } }))
  }, [])

  return { scrollViewRef, onRowLayout, onPillLayout }
}
