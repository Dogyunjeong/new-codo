import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useTheme } from '../../../hooks/useTheme'
import { isStepSeenOnlyByAuthor } from '../../cards/isStepSeenOnlyByAuthor'
import { StepContent } from '../../cards/StepContent'
import { StepHashtags } from '../../cards/StepHashtags'
import { StepLink } from '../../cards/StepLink'
import { StepPhotos } from '../../cards/StepPhotos'
import { StepAuthorRow, WithYouPeople } from '../../step-line'
import { getPersonName } from '../personNames'
import { getStepPerson, getWithYouPeople } from './stepPeople'

interface StepItselfProps {
  step: StepOnLine
  isOwnStep: boolean
}

/** Who shared the step and when, everything they shared, and the people who are with them. */
export const StepItself: React.FC<StepItselfProps> = ({ step, isOwnStep }) => {
  const theme = useTheme()
  const { user } = useAuth()
  const { openAuthor, openLink } = useStepActions()
  const { author, journey, previousStep, linkUrl } = step
  const isFirstRow = !previousStep && !step.inspiredBy
  const reader = {
    name: user?.displayName ?? user?.username ?? '',
    avatarUrl: user?.photoURL ?? undefined,
    isMe: true,
  }

  return (
    <StepAuthorRow
      author={getStepPerson(author, user?.userId)}
      date={step.happenedAt}
      sharedAt={step.createdAt}
      moment={step.moment}
      isMilestone={step.isMilestone}
      isFirstStep={!!journey && !previousStep}
      isPrivate={isStepSeenOnlyByAuthor(step)}
      enters={previousStep ? 'solid' : 'none'}
      onAuthorPress={() => openAuthor(author.userId)}
      spaceAbove={isFirstRow ? theme.spacing.lg : 0}
    >
      <StepContent content={step.content} textSize="xlarge" />
      <StepPhotos photoUrls={step.photoUrls} />
      <StepHashtags hashtags={step.hashtags} />
      {!!linkUrl && <StepLink linkUrl={linkUrl} onPress={() => openLink(linkUrl)} />}
      <WithYouPeople
        people={getWithYouPeople(step, reader)}
        totalCount={step.likesCount}
        authorName={getPersonName(author)}
        isOwnStep={isOwnStep}
      />
    </StepAuthorRow>
  )
}
