import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Button } from '../common/Button'
import { JourneyNoteCard } from './JourneyNoteCard'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneysEmptyStateProps {
  onNewJourneyPress: () => void
}

export const MyJourneysEmptyState: React.FC<MyJourneysEmptyStateProps> = ({
  onNewJourneyPress,
}) => {
  const { t } = useTranslation()

  return (
    <JourneyNoteCard
      title={t('journey.myJourneys.empty.title')}
      message={t('journey.myJourneys.empty.message')}
      testID={myJourneysTestIds.empty}
    >
      <Button
        testID={`${myJourneysTestIds.empty}-action-button`}
        title={t('journey.myJourneys.empty.action')}
        onPress={onNewJourneyPress}
        style={styles.newJourneyButton}
      />
    </JourneyNoteCard>
  )
}

const styles = StyleSheet.create({
  newJourneyButton: {
    alignSelf: 'flex-start',
  },
})
