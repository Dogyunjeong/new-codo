import React from 'react'
import { useTranslation } from 'react-i18next'
import type { StepDetails } from '@base/shared-types'
import { ProfileOverview, ProfileTabId } from '../../../hooks/profile/profileData'
import { ProfileData } from '../../../hooks/profile/useProfileData'
import { useToast } from '../../common/Toast'
import { getFirstName } from '../../people/personNames'
import { OtherProfileTop } from './OtherProfileTop'
import { OtherStepsNotice } from './OtherStepsNotice'
import { OwnProfileTabs } from './OwnProfileTabs'
import { OwnProfileTop } from './OwnProfileTop'
import { OwnStepsNotice } from './OwnStepsNotice'
import { ProfileStepList } from './ProfileStepList'
import { ProfileStepRow } from './ProfileStepRow'
import { SavedStepRow } from './SavedStepRow'
import { SectionTitle } from './SectionTitle'
import { getStepRowActions } from './stepRowActions'
import { getStepRowLayout, isInspirationShownIn } from './stepRowLayout'
import { StepsPlaceholder } from './StepsPlaceholder'
import { useStepRowActions } from './useStepRowActions'

interface ProfileContentProps {
  overview: ProfileOverview
  profileData: ProfileData
  isOwnProfile: boolean
  onStepMenuPress: (step: StepDetails) => void
}

/** A profile that has loaded. */
export const ProfileContent: React.FC<ProfileContentProps> = ({
  overview,
  profileData,
  isOwnProfile,
  onStepMenuPress,
}) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const allRowActions = useStepRowActions(profileData, onStepMenuPress)

  const { stepLists, activeTab, openTab } = profileData
  const { profile } = overview
  const firstName = getFirstName(profile)
  const visibleStepsCount = stepLists.mySteps?.length ?? 0
  const isOwnStep = (step: StepDetails) => isOwnProfile && step.author.userId === profile.userId

  const renderStep = (step: StepDetails) => {
    const isOwn = isOwnStep(step)
    const rowActions = getStepRowActions(allRowActions, isOwn)

    if (getStepRowLayout(activeTab, isOwn) === 'card') {
      return <SavedStepRow step={step} actions={rowActions} />
    }

    return (
      <ProfileStepRow
        step={step}
        actions={rowActions}
        isInspirationShown={isInspirationShownIn(activeTab)}
      />
    )
  }

  const renderProfileTop = () => {
    if (isOwnProfile) {
      return <OwnProfileTop overview={overview} visibleStepsCount={visibleStepsCount} />
    }

    return (
      <OtherProfileTop
        overview={overview}
        visibleStepsCount={visibleStepsCount}
        onFollowingChange={profileData.showFollowing}
      />
    )
  }

  const renderStepsHeading = (showListStart: () => void) => {
    if (isOwnProfile) {
      const handleTabPress = (tabId: ProfileTabId) => {
        showListStart()
        openTab(tabId)
      }

      return <OwnProfileTabs activeTab={activeTab} onTabPress={handleTabPress} />
    }

    if (visibleStepsCount === 0) {
      return null
    }

    return <SectionTitle title={t('profile.view.steps.title', { firstName })} />
  }

  const renderEmptyNotice = () => {
    if (isOwnProfile) {
      return <OwnStepsNotice tabId={activeTab} />
    }

    return <OtherStepsNotice firstName={firstName} />
  }

  const handleRefresh = async () => {
    const isLoaded = await profileData.loadProfile()

    if (!isLoaded) {
      showToast({ message: t('profile.view.actionError.refresh'), variant: 'error' })
    }
  }

  return (
    <ProfileStepList
      steps={stepLists[activeTab] ?? []}
      renderStep={renderStep}
      profileTop={renderProfileTop()}
      renderStepsHeading={renderStepsHeading}
      isStepsHeadingSticky={isOwnProfile}
      placeholder={
        <StepsPlaceholder
          isLoaded={stepLists[activeTab] !== undefined}
          hasFailed={profileData.hasActiveTabFailed}
          onRetry={profileData.retryLoadingTab}
          emptyNotice={renderEmptyNotice()}
        />
      }
      onRefresh={handleRefresh}
    />
  )
}
