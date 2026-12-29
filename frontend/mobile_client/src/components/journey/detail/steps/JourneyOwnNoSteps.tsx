import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Button } from '../../../common/Button'
import { JourneyNoteCard } from '../../JourneyNoteCard'
import { journeyStepsTestIds } from './journeyStepsTestIds'

interface JourneyOwnNoStepsProps {
  onAddStepPress: () => void
}

/** The start of the reader's own journey, before its first step */
export const JourneyOwnNoSteps: React.FC<JourneyOwnNoStepsProps> = ({ onAddStepPress }) => {
  const { t } = useTranslation()

  return (
    <JourneyNoteCard
      title={t('journey.steps.firstStep.question')}
      message={t('journey.steps.firstStep.message')}
      testID={journeyStepsTestIds.noSteps}
    >
      <Button
        title={t('journey.steps.firstStep.addButton')}
        size="medium"
        onPress={onAddStepPress}
        style={styles.addButton}
        testID={journeyStepsTestIds.addFirstStepButton}
      />
    </JourneyNoteCard>
  )
}

const styles = StyleSheet.create({
  addButton: {
    alignSelf: 'flex-start',
  },
})
