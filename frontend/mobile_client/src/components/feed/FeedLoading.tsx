import React, { Fragment } from 'react'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { HomeStoryBand } from '../home/HomeStoryBand'
import { HomeStorySkeleton } from '../home/HomeStorySkeleton'

interface FeedLoadingProps {
  skeletonsCount: number
  testID?: string
}

/** The shapes of the stories that are on their way */
export const FeedLoading: React.FC<FeedLoadingProps> = ({ skeletonsCount, testID }) => (
  <SkeletonLoadingArea testID={testID}>
    {Array.from({ length: skeletonsCount }, (_, skeletonIndex) => (
      <Fragment key={skeletonIndex}>
        {skeletonIndex > 0 ? <HomeStoryBand /> : null}
        <HomeStorySkeleton />
      </Fragment>
    ))}
  </SkeletonLoadingArea>
)
