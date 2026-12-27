import { useRouter } from 'expo-router'
import React from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { journeyTestIds } from '../../src/components/journey/journeyTestIds'
import { MyJourneysContent } from '../../src/components/journey/MyJourneysContent'
import { MyJourneysHeader } from '../../src/components/journey/MyJourneysHeader'
import { Theme } from '../../src/constants/theme'
import { useMyJourneys } from '../../src/hooks/journey/useMyJourneys'
import { useThemedStyles } from '../../src/hooks/useThemedStyles'

export default function MyJourneysScreen() {
  const router = useRouter()
  const styles = useThemedStyles(createStyles)
  const myJourneys = useMyJourneys()
  // The empty state has a New Journey button of its own.
  const isEmpty = myJourneys.journeys?.length === 0

  const openNewJourneyForm = () => router.push('/journey-form')

  const openJourney = (journeyId: string) =>
    router.push({ pathname: '/journey/[journeyId]', params: { journeyId } })

  return (
    <SafeAreaView
      testID={journeyTestIds.myJourneys.screen}
      edges={['top']}
      style={styles.screen}
    >
      <MyJourneysHeader onNewJourneyPress={isEmpty ? undefined : openNewJourneyForm} />
      <MyJourneysContent
        myJourneys={myJourneys}
        onJourneyPress={openJourney}
        onNewJourneyPress={openNewJourneyForm}
      />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
