import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useOpenStepLink } from '../../hooks/feed/useOpenStepLink'
import { StepBody } from '../cards/StepBody'
import { StepTags } from '../cards/StepTags'

interface MyJourneyLastStepProps {
  step: StepDetails
  onStepPress: (stepId: string) => void
}

/** What the last step holds, with the parts of a post card. */
export const MyJourneyLastStep: React.FC<MyJourneyLastStepProps> = ({ step, onStepPress }) => {
  const { id, linkUrl } = step
  const openLink = useOpenStepLink()
  const openThisStep = () => onStepPress(id)

  return (
    <>
      <StepBody
        step={step}
        onPress={openThisStep}
        onLinkPress={linkUrl ? () => openLink(linkUrl) : undefined}
      />
      <StepTags step={step} onHashtagPress={openThisStep} />
    </>
  )
}
