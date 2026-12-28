import React from 'react'
import type { StepStory } from '@base/shared-types'
import type { StepActions } from '../../hooks/feed/useStepActions'
import { isStepSeenOnlyByAuthor } from '../cards/isStepSeenOnlyByAuthor'
import { getStepPerson } from '../feed/step-detail/stepPeople'
import { NextStepPrompt, RelatedPeopleRow, YourLastStepRow } from '../step-line'
import { homeTestIds } from './homeTestIds'
import { JourneyTitleRow } from './JourneyTitleRow'

interface Props {
  lastStep: StepStory
  stepActions: StepActions
  /** Without a journey id the reader picks where the step goes */
  onAddStepPress: (journeyId?: string) => void
  onRelatedPeoplePress: (step: StepStory) => void
}

/** The reader's own last step, who related to it, and the question about what came next */
export const OwnLastStep: React.FC<Props> = ({
  lastStep,
  stepActions,
  onAddStepPress,
  onRelatedPeoplePress,
}) => {
  const { journey, outcome } = lastStep

  return (
    <>
      {journey ? (
        <JourneyTitleRow
          title={journey.title}
          onPress={() => stepActions.openJourney(journey.journeyId)}
          testID={homeTestIds.ownJourney.title}
        />
      ) : null}
      <YourLastStepRow
        text={lastStep.content}
        hasPhotos={lastStep.photoUrls.length > 0}
        date={lastStep.happenedAt}
        isPrivate={isStepSeenOnlyByAuthor(lastStep)}
        moment={lastStep.moment}
        isMilestone={lastStep.isMilestone}
        leaves="middle"
        onPress={() => stepActions.openStep(lastStep.id)}
        testID={homeTestIds.ownJourney.lastStep}
      />
      <RelatedPeopleRow
        people={outcome.people.map((person) => getStepPerson(person, lastStep.author.userId))}
        totalCount={outcome.peopleCount}
        relatedStep="it"
        position="middle"
        onPress={() => onRelatedPeoplePress(lastStep)}
        testID={homeTestIds.ownJourney.relatedPeople}
      />
      <NextStepPrompt
        lastStepDate={lastStep.happenedAt}
        onPress={() => onAddStepPress(journey?.journeyId)}
        testID={homeTestIds.ownJourney.nextStep}
      />
    </>
  )
}
