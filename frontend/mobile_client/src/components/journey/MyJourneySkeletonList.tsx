import React from 'react'
import { StyleSheet } from 'react-native'
import { SectionBand } from '../common/SectionBand'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { MyJourneySkeleton } from './MyJourneySkeleton'
import { myJourneysTestIds } from './myJourneysTestIds'

export const MyJourneySkeletonList: React.FC = () => (
  <SkeletonLoadingArea testID={myJourneysTestIds.loading} style={styles.list}>
    <MyJourneySkeleton nameWidth={200} wordsWidth={320} />
    <SectionBand />
    <MyJourneySkeleton nameWidth={140} wordsWidth={280} />
  </SkeletonLoadingArea>
)

const styles = StyleSheet.create({
  list: {
    flex: 1,
    overflow: 'hidden',
  },
})
