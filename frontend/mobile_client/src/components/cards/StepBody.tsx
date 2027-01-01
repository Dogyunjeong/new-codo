import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StepContent } from './StepContent'
import { StepLink } from './StepLink'
import { StepPhotos } from './StepPhotos'

interface StepBodyProps {
  step: Pick<StepDetails, 'content' | 'photoUrls' | 'linkUrl'>
  /** Opens the step, from its text or a photo */
  onPress?: () => void
  onLinkPress?: () => void
}

/** What the author shared: the text, photos and link of a step, as parts of a card's column. */
export const StepBody: React.FC<StepBodyProps> = ({ step, onPress, onLinkPress }) => {
  const { content, photoUrls, linkUrl } = step

  return (
    <>
      <StepContent content={content} onPress={onPress} />
      <StepPhotos photoUrls={photoUrls} onPress={onPress} />
      {!!linkUrl && <StepLink linkUrl={linkUrl} onPress={onLinkPress} />}
    </>
  )
}
