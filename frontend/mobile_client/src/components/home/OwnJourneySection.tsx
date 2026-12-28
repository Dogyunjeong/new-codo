import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { StepStory } from '@base/shared-types'
import { Theme } from '../../constants/theme'
import type { OwnLineState } from '../../hooks/feed/ownLineState'
import type { StepActions } from '../../hooks/feed/useStepActions'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { NextStepPrompt } from '../step-line'
import { homeTestIds } from './homeTestIds'
import { JourneyTitleRow } from './JourneyTitleRow'
import { OwnJourneyLoadFailed } from './OwnJourneyLoadFailed'
import { OwnJourneySkeleton } from './OwnJourneySkeleton'
import { OwnJourneyStart } from './OwnJourneyStart'
import { OwnLastStep } from './OwnLastStep'

interface Props {
  ownLine: OwnLineState
  stepActions: StepActions
  onStartJourneyPress: () => void
  onAddStepPress: (journeyId?: string) => void
  onRelatedPeoplePress: (step: StepStory) => void
  onTryAgainPress: () => void
}

/** The reader's own journey, always first on Home and independent of the feed below */
export const OwnJourneySection: React.FC<Props> = (props) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      role="group"
      aria-label={t('home.ownJourney.label')}
      testID={homeTestIds.ownJourney.section}
      style={styles.section}
    >
      <OwnJourneyContent {...props} />
    </View>
  )
}

const OwnJourneyContent: React.FC<Props> = ({
  ownLine,
  stepActions,
  onStartJourneyPress,
  onAddStepPress,
  onRelatedPeoplePress,
  onTryAgainPress,
}) => {
  switch (ownLine.type) {
    case 'loading':
      return <OwnJourneySkeleton />
    case 'failed':
      return <OwnJourneyLoadFailed onTryAgainPress={onTryAgainPress} />
    case 'noJourney':
      return <OwnJourneyStart onStartJourneyPress={onStartJourneyPress} />
    case 'journeyWithoutSteps':
      return (
        <>
          <JourneyTitleRow
            title={ownLine.journey.title}
            onPress={() => stepActions.openJourney(ownLine.journey.id)}
            testID={homeTestIds.ownJourney.title}
          />
          <NextStepPrompt
            onPress={() => onAddStepPress(ownLine.journey.id)}
            testID={homeTestIds.ownJourney.nextStep}
          />
        </>
      )
    case 'lastStep':
      return (
        <OwnLastStep
          lastStep={ownLine.lastStep}
          stepActions={stepActions}
          onAddStepPress={onAddStepPress}
          onRelatedPeoplePress={onRelatedPeoplePress}
        />
      )
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      backgroundColor: theme.colors.background,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.md,
    },
  })
