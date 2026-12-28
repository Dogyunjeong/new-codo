import React from 'react'
import { StyleSheet } from 'react-native'
import type { StepStory } from '@base/shared-types'
import { getStepPerson } from '../feed/step-detail/stepPeople'
import { getLinePosition, LineRow } from '../line'
import { RelatedPeopleRow } from '../step-line'
import { homeTestIds } from './homeTestIds'

interface Props {
  story: StepStory
  readerId?: string
  onRelatedPeoplePress: (step: StepStory) => void
}

/**
 * Who related to the step, or a short end of the line. Dotted only below a journey's last step:
 * a solid end says that the journey goes on.
 */
export const HomeStoryEnd: React.FC<Props> = ({ story, readerId, onRelatedPeoplePress }) => {
  const { outcome, moment, isLastStep } = story
  const position = getLinePosition(moment)
  const leaves = isLastStep ? 'open' : position

  if (outcome.people.length === 0) {
    return <LineRow position={position} leaves={leaves} style={styles.lineEnd} />
  }

  return (
    <RelatedPeopleRow
      people={outcome.people.map((person) => getStepPerson(person, readerId))}
      totalCount={outcome.peopleCount}
      position={position}
      leaves={leaves}
      isBranchShown={false}
      onPress={() => onRelatedPeoplePress(story)}
      testID={homeTestIds.story.relatedPeople(story.id)}
    />
  )
}

const styles = StyleSheet.create({
  lineEnd: {
    height: 20,
  },
})
