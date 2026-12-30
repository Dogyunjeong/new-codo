import React from 'react'
import { ProfileOverview } from '../../../hooks/profile/profileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { SectionBand } from '../../common/SectionBand'
import { getFirstName } from '../../people/personNames'
import { AddBioButton } from './AddBioButton'
import { OwnJourneys } from './OwnJourneys'
import { OwnProfileActions } from './OwnProfileActions'
import { ProfileIntro } from './ProfileIntro'

interface OwnProfileTopProps {
  overview: ProfileOverview
  visibleStepsCount: number
}

export const OwnProfileTop: React.FC<OwnProfileTopProps> = ({ overview, visibleStepsCount }) => {
  const { profile, journeys } = overview
  const navigation = useProfileNavigation()

  return (
    <>
      <ProfileIntro
        profile={profile}
        visibleStepsCount={visibleStepsCount}
        actions={
          <OwnProfileActions
            onEditPress={navigation.openEditProfile}
            onSettingsPress={navigation.openSettings}
          />
        }
        bioPlaceholder={<AddBioButton onPress={navigation.openEditProfile} />}
        onFollowListPress={(tab) => navigation.openFollowList(profile.userId, tab)}
      />
      <SectionBand />
      <OwnJourneys
        firstName={getFirstName(profile)}
        journeys={journeys}
        onJourneyPress={navigation.openJourney}
        onViewAllPress={navigation.openMyJourneyTab}
        onNewJourneyPress={navigation.openNewJourney}
      />
      <SectionBand />
    </>
  )
}
