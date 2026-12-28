import type { OwnJourney } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getMyJourneyLabel } from './getMyJourneyLabel'
import { getMyJourneyTexts } from './getMyJourneyTexts'
import { MyJourneyLatestAnswer } from './MyJourneyLatestAnswer'
import { MyJourneyLine } from './MyJourneyLine'
import { MyJourneyNews } from './MyJourneyNews'
import { myJourneysTestIds } from './myJourneysTestIds'
import { MyJourneySummary } from './MyJourneySummary'

export interface MyJourneySectionActions {
  onJourneyPress: (journeyId: string) => void
  onAddStepPress: (journeyId: string) => void
  onAnswerPress: (stepId: string) => void
}

interface MyJourneySectionProps extends MyJourneySectionActions {
  journey: OwnJourney
}

/**
 * One journey on the My Journeys tab. The press area that opens the journey lies
 * behind the rest, because the ring and the related person are buttons too, and a
 * button can't hold other buttons.
 */
export const MyJourneySection: React.FC<MyJourneySectionProps> = ({
  journey,
  onJourneyPress,
  onAddStepPress,
  onAnswerPress,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const texts = getMyJourneyTexts(journey, t, i18n.language)
  const { lastStep, latestAnswer } = journey

  return (
    <View style={styles.section}>
      <Pressable
        testID={myJourneysTestIds.journeyCard(journey.id)}
        accessibilityRole="button"
        accessibilityLabel={getMyJourneyLabel(journey, texts, t)}
        accessibilityHint={t('common.cards.openJourneyHint')}
        onPress={() => onJourneyPress(journey.id)}
        style={({ pressed }) => [StyleSheet.absoluteFill, pressed && styles.pressed]}
      />
      <MyJourneySummary journey={journey} texts={texts} />
      <MyJourneyLine journey={journey} onAddStepPress={onAddStepPress} />
      {latestAnswer && (
        <MyJourneyLatestAnswer
          journeyId={journey.id}
          latestAnswer={latestAnswer}
          onStepPress={onAnswerPress}
        />
      )}
      {lastStep && texts.news && (
        <MyJourneyNews
          news={texts.news}
          likedBy={lastStep.likedBy}
          isBelowAnswer={latestAnswer !== null}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      paddingTop: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceMuted,
    },
  })
