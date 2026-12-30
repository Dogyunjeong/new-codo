import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import type { JourneySummary } from '@base/shared-types'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'
import { EmptyState } from '../../common/EmptyState'
import { JourneyStrip } from './JourneyStrip'
import { profileViewTestIds } from './profileViewTestIds'
import { SectionTitle } from './SectionTitle'

interface OwnJourneysProps {
  firstName: string
  journeys: JourneySummary[]
  onJourneyPress: (journeyId: string) => void
  onViewAllPress: () => void
  onNewJourneyPress: () => void
}

export const OwnJourneys: React.FC<OwnJourneysProps> = ({
  firstName,
  journeys,
  onJourneyPress,
  onViewAllPress,
  onNewJourneyPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const title = t('profile.view.journeys.title', { firstName })

  if (journeys.length === 0) {
    return (
      <>
        <SectionTitle title={title} />
        <EmptyState
          iconName="route"
          title={t('profile.view.journeys.empty.title')}
          message={t('profile.view.journeys.empty.message')}
          actionLabel={t('profile.view.journeys.empty.action')}
          onActionPress={onNewJourneyPress}
          testID={profileViewTestIds.emptyJourneys}
        />
      </>
    )
  }

  return (
    <>
      <SectionTitle
        title={title}
        action={
          <Button
            title={t('profile.view.journeys.viewAll')}
            accessibilityLabel={t('profile.view.journeys.viewAllLabel')}
            variant="ghost"
            onPress={onViewAllPress}
            style={styles.viewAllButton}
            textStyle={styles.viewAllText}
            testID={profileViewTestIds.viewAllJourneysButton}
          />
        }
      />
      <JourneyStrip journeys={journeys} onJourneyPress={onJourneyPress} />
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    viewAllButton: {
      marginRight: -theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    viewAllText: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
