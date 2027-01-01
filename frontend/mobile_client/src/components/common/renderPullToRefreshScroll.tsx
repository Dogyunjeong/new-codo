import React, { ReactElement } from 'react'
import { Platform, ScrollView, ScrollViewProps } from 'react-native'

const renderScrollWithoutGlideEvents = (
  props: ScrollViewProps
): ReactElement<ScrollViewProps> => (
  <ScrollView {...props} onMomentumScrollBegin={undefined} onMomentumScrollEnd={undefined} />
)

/**
 * The `renderScrollComponent` of every list with pull to refresh.
 *
 * While a list glides, React Native ignores taps on it. Pulling down on a list that still glides
 * to its top hands the touch to pull to refresh, and Android then never reports the end of the
 * glide, so the list would ignore all taps until it is scrolled again. Android itself already
 * keeps a tap on a gliding list from pressing anything, so there we go without these events.
 */
export const renderPullToRefreshScroll = Platform.select({
  android: renderScrollWithoutGlideEvents,
})
