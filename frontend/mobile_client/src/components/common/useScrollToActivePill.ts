import { useEffect, useRef } from 'react'
import type { LayoutRectangle, ScrollView, ScrollViewProps } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { getScrollOffsetToShowPill } from './getScrollOffsetToShowPill'

const SCROLL_EVENT_INTERVAL = 32

/** Brings a pill that sticks out of a scrolling row fully into view when it becomes the active one. */
export const useScrollToActivePill = <PillId extends string>(activePillId: PillId) => {
  const isReducedMotion = useReducedMotion()
  const scrollViewRef = useRef<ScrollView>(null)
  const pillPlaces = useRef(new Map<PillId, LayoutRectangle>())
  const scrollOffset = useRef(0)
  const visibleWidth = useRef(0)

  useEffect(() => {
    const pill = pillPlaces.current.get(activePillId)

    if (!pill || visibleWidth.current === 0) {
      return
    }

    const newOffset = getScrollOffsetToShowPill({
      pill,
      scrollOffset: scrollOffset.current,
      visibleWidth: visibleWidth.current,
    })

    if (newOffset === null) {
      return
    }

    scrollViewRef.current?.scrollTo({ x: newOffset, animated: !isReducedMotion })
  }, [activePillId, isReducedMotion])

  const setPillPlace = (pillId: PillId, place: LayoutRectangle) => {
    pillPlaces.current.set(pillId, place)
  }

  const scrollViewProps: Pick<ScrollViewProps, 'onLayout' | 'onScroll' | 'scrollEventThrottle'> = {
    onLayout: ({ nativeEvent }) => {
      visibleWidth.current = nativeEvent.layout.width
    },
    onScroll: ({ nativeEvent }) => {
      scrollOffset.current = nativeEvent.contentOffset.x
    },
    scrollEventThrottle: SCROLL_EVENT_INTERVAL,
  }

  return { scrollViewRef, scrollViewProps, setPillPlace }
}
