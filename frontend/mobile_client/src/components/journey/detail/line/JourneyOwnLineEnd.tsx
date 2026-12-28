import React from 'react'
import { StyleSheet, View } from 'react-native'
import type { useJourneyCategoryQuestion } from '../../../../hooks/journey/detail/useJourneyCategoryQuestion'
import { NextStepPrompt } from '../../../step-line'
import { JourneyCategoryQuestion } from './JourneyCategoryQuestion'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyOwnLineEndProps {
  lastStepDate: Date
  categoryQuestion: ReturnType<typeof useJourneyCategoryQuestion>
  onAddStepPress: () => void
}

/** What stands below the last step of the reader's own journey */
export const JourneyOwnLineEnd: React.FC<JourneyOwnLineEndProps> = ({
  lastStepDate,
  categoryQuestion,
  onAddStepPress,
}) => {
  if (categoryQuestion.isAsked) {
    return (
      <JourneyCategoryQuestion
        isSaving={categoryQuestion.isSaving}
        onCategoryPress={(category) => void categoryQuestion.chooseCategory(category)}
        onNotNowPress={categoryQuestion.dismiss}
      />
    )
  }

  return (
    <View style={styles.prompt}>
      <NextStepPrompt
        lastStepDate={lastStepDate}
        leaves="none"
        spaceAbove={28}
        onPress={onAddStepPress}
        testID={journeyLineTestIds.nextStepPrompt}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  prompt: {
    paddingBottom: 40,
  },
})
