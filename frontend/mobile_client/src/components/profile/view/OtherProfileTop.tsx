import React from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../../constants/testIds'
import { ProfileOverview } from '../../../hooks/profile/profileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { SectionBand } from '../../common/SectionBand'
import { getFirstName } from '../../people/personNames'
import { FollowButton } from '../follow/FollowButton'
import { JourneyStrip } from './JourneyStrip'
import { ProfileIntro } from './ProfileIntro'
import { SectionTitle } from './SectionTitle'

interface OtherProfileTopProps {
  overview: ProfileOverview
  visibleStepsCount: number
  onFollowingChange: (isFollowing: boolean) => void
}

export const OtherProfileTop: React.FC<OtherProfileTopProps> = ({
  overview,
  visibleStepsCount,
  onFollowingChange,
}) => {
  const { t } = useTranslation()
  const navigation = useProfileNavigation()
  const { profile, journeys, isFollowing } = overview

  return (
    <>
      <ProfileIntro
        profile={profile}
        visibleStepsCount={visibleStepsCount}
        actions={
          <FollowButton
            person={profile}
            isFollowing={isFollowing}
            onFollowingChange={onFollowingChange}
            testID={testIds.profile.followButton}
          />
        }
        onFollowListPress={(tab) => navigation.openFollowList(profile.userId, tab)}
      />
      <SectionBand />
      {journeys.length > 0 && (
        <>
          <SectionTitle
            title={t('profile.view.journeys.title', {
              firstName: getFirstName(profile),
            })}
          />
          <JourneyStrip journeys={journeys} onJourneyPress={navigation.openJourney} />
          <SectionBand />
        </>
      )}
    </>
  )
}
