import React from 'react'
import type { StepDetails } from '@base/shared-types'
import type { StepActions } from '../../hooks/feed/useStepActions'
import { StepContent } from '../cards/StepContent'
import { StepHashtags } from '../cards/StepHashtags'
import { StepLink } from '../cards/StepLink'
import { StepPhotos } from '../cards/StepPhotos'

interface Props {
  step: StepDetails
  stepActions: StepActions
}

/** What the author shared. Words, photos and hashtags open the step, a link opens its page. */
export const HomeStoryContent: React.FC<Props> = ({ step, stepActions }) => {
  const { id, content, photoUrls, linkUrl, hashtags } = step
  const openThisStep = () => stepActions.openStep(id)

  return (
    <>
      <StepContent content={content} onPress={openThisStep} textSize="large" />
      <StepPhotos photoUrls={photoUrls} onPhotoPress={openThisStep} />
      {linkUrl ? <StepLink linkUrl={linkUrl} onPress={() => stepActions.openLink(linkUrl)} /> : null}
      <StepHashtags hashtags={hashtags} onHashtagPress={openThisStep} />
    </>
  )
}
