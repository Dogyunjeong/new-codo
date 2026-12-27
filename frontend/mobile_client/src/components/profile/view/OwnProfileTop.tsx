import React from 'react'
import { ProfileOverview } from '../../../hooks/profile/profileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { AddBioButton } from './AddBioButton'
import { getFirstName } from './getFirstName'
import { OwnJourneys } from './OwnJourneys'
import { OwnProfileActions } from './OwnProfileActions'
import { ProfileIntro } from './ProfileIntro'
import { SectionBand } from './SectionBand'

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
        firstName={getFirstName(profile.displayName)}
        journeys={journeys}
        onJourneyPress={navigation.openJourney}
        onViewAllPress={navigation.openMyJourneyTab}
        onNewJourneyPress={navigation.openNewJourney}
      />
      <SectionBand />
    </>
  )
}
