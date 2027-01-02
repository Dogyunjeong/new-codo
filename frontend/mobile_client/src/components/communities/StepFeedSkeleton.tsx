import React from 'react'
import { testIds } from '../../constants/testIds'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { StepDivider } from '../discover/StepDivider'
import { StepRowSkeleton } from '../discover/StepRowSkeleton'

export const StepFeedSkeleton: React.FC = () => (
  <SkeletonLoadingArea testID={testIds.common.loadingIndicator}>
    <StepRowSkeleton />
    <StepDivider />
    <StepRowSkeleton />
    <StepDivider />
    <StepRowSkeleton />
  </SkeletonLoadingArea>
)
