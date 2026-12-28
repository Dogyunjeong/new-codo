import type { StepAnswer } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { RelatedPeopleRow } from '../step-line'
import { getStepShortText } from '../step-line/getStepShortText'
import { getStepPerson } from './getStepPerson'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneyLatestAnswerProps {
  journeyId: string
  latestAnswer: StepAnswer
  onStepPress: (stepId: string) => void
}

/** The last person who related to a step of this journey. */
export const MyJourneyLatestAnswer: React.FC<MyJourneyLatestAnswerProps> = ({
  journeyId,
  latestAnswer: { ownStep, answer },
  onStepPress,
}) => {
  const { t } = useTranslation()

  return (
    <View style={styles.answer}>
      <RelatedPeopleRow
        testID={myJourneysTestIds.latestAnswer(journeyId)}
        people={[getStepPerson(answer.author)]}
        relatedStep={{ yourStepDate: ownStep.happenedAt }}
        quote={getStepShortText({ text: answer.excerpt, hasPhotos: answer.hasPhotos }, t)}
        onPress={() => onStepPress(answer.stepId)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // The curve of the JourneyTrace above ends here, at the avatar.
  answer: {
    pointerEvents: 'box-none',
    paddingTop: 10,
    paddingLeft: 48,
  },
})
