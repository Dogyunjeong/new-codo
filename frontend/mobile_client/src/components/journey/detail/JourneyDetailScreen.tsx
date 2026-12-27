import { useRouter } from 'expo-router'
import React from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useJourneyDetail } from '../../../hooks/journey/detail/useJourneyDetail'
import { JourneyDetailFrame } from './JourneyDetailFrame'
import { JourneyDetailSkeleton } from './JourneyDetailSkeleton'
import { JourneyLoadError } from './JourneyLoadError'
import { JourneyNotAvailable } from './JourneyNotAvailable'
import { OtherJourneyDetail } from './OtherJourneyDetail'
import { OwnJourneyDetail } from './OwnJourneyDetail'

interface JourneyDetailScreenProps {
  journeyId: string
}

export const JourneyDetailScreen: React.FC<JourneyDetailScreenProps> = ({ journeyId }) => {
  const router = useRouter()
  const { user } = useAuth()
  const journeyDetail = useJourneyDetail(journeyId, user?.userId)
  const { state, retry } = journeyDetail

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    // A link opened directly has no earlier screen.
    router.replace('/')
  }

  if (state.status === 'loading') {
    return (
      <JourneyDetailFrame onBackPress={handleBackPress}>
        <JourneyDetailSkeleton />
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
