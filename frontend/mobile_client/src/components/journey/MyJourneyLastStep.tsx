import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useOpenStepLink } from '../../hooks/feed/useOpenStepLink'
import { StepContent } from '../cards/StepContent'
import { StepLink } from '../cards/StepLink'
import { StepPhotos } from '../cards/StepPhotos'
import { StepTags } from '../cards/StepTags'

interface MyJourneyLastStepProps {
  step: StepDetails
  onStepPress: (stepId: string) => void
}

/** What the last step holds, with the parts of a post card. */
export const MyJourneyLastStep: React.FC<MyJourneyLastStepProps> = ({ step, onStepPress }) => {
  const { id, content, photoUrls, linkUrl } = step
  const openLink = useOpenStepLink()
  const openThisStep = () => onStepPress(id)

  return (
    <>
      <StepContent content={content} onPress={openThisStep} />
      <StepPhotos photoUrls={photoUrls} onPhotoPress={openThisStep} />
      {!!linkUrl && <StepLink linkUrl={linkUrl} onPress={() => openLink(linkUrl)} />}
      <StepTags step={step} onHashtagPress={openThisStep} />
    </>
  )
}
