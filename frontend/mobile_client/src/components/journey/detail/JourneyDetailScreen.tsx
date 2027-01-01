import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useAuth } from '../../../contexts/AuthContext'
import { useJourneyDetail } from '../../../hooks/journey/detail/useJourneyDetail'
import { useGoBackOr } from '../../../hooks/useGoBackOr'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyDetailFrame } from './JourneyDetailFrame'
import { JourneyLoadError } from './JourneyLoadError'
import { JourneyNotAvailable } from './JourneyNotAvailable'
import { JourneyStepsSkeleton } from './steps/JourneyStepsSkeleton'
import { OtherJourneyDetail } from './OtherJourneyDetail'
import { OwnJourneyDetail } from './OwnJourneyDetail'

interface JourneyDetailScreenProps {
  journeyId: string
}

export const JourneyDetailScreen: React.FC<JourneyDetailScreenProps> = ({ journeyId }) => {
  const { user } = useAuth()
  const journeyDetail = useJourneyDetail(journeyId, user?.userId)
  const { state, retry } = journeyDetail

  const handleBackPress = useGoBackOr('/')

  if (state.status === 'loading') {
    return (
      <JourneyDetailFrame onBackPress={handleBackPress}>
        <View testID={journeyTestIds.detail.loading} style={styles.loading}>
          <JourneyStepsSkeleton />
        </View>
      </JourneyDetailFrame>
    )
  }

  if (state.status === 'error') {
    return (
      <JourneyDetailFrame onBackPress={handleBackPress}>
        <JourneyLoadError onRetry={retry} />
      </JourneyDetailFrame>
    )
  }

  if (state.status === 'notAvailable') {
    return (
      <JourneyDetailFrame onBackPress={handleBackPress}>
        <JourneyNotAvailable />
      </JourneyDetailFrame>
    )
  }

  if (state.detail.journey.userId === user?.userId) {
    return (
      <OwnJourneyDetail
        detail={state.detail}
        journeyDetail={journeyDetail}
        onBackPress={handleBackPress}
      />
    )
  }

  return (
    <OtherJourneyDetail
      detail={state.detail}
      journeyDetail={journeyDetail}
      onBackPress={handleBackPress}
    />
  )
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },
})
