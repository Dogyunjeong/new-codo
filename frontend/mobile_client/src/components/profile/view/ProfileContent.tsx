import React from 'react'
import { useTranslation } from 'react-i18next'
import type { StepDetails } from '@base/shared-types'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { useOpenStepLink } from '../../../hooks/feed/useOpenStepLink'
import { ProfileOverview, ProfileTabId } from '../../../hooks/profile/profileData'
import { ProfileData } from '../../../hooks/profile/useProfileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { useProfileStepReactions } from '../../../hooks/profile/useProfileStepReactions'
import { useStepSharing } from '../../../hooks/profile/useStepSharing'
import { EmptyState, useToast } from '../../common'
import { getFirstName } from '../../feed/personNames'
import { OtherProfileTop } from './OtherProfileTop'
import { OwnProfileTabs } from './OwnProfileTabs'
import { OwnProfileTop } from './OwnProfileTop'
import { OwnStepsNotice } from './OwnStepsNotice'
import { ProfileStepList } from './ProfileStepList'
import { ProfileStepRow } from './ProfileStepRow'
import { profileViewTestIds } from './profileViewTestIds'
import { SavedStepRow } from './SavedStepRow'
import { SectionTitle } from './SectionTitle'
import { getStepRowActions, StepRowActions } from './stepRowActions'
import { getStepRowLayout, isInspirationShownIn } from './stepRowLayout'
import { StepsPlaceholder } from './StepsPlaceholder'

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
  const { showModal: openAddStep } = useAddStepModal()
  const navigation = useProfileNavigation()
  const { toggleLike, toggleSave } = useProfileStepReactions(profileData)
  const { shareStep } = useStepSharing()
  const openLink = useOpenStepLink()

  const { stepLists, activeTab, openTab } = profileData
  const { profile } = overview
  const firstName = getFirstName(profile)
  const visibleStepsCount = stepLists.mySteps?.length ?? 0
  const isOwnStep = (step: StepDetails) => isOwnProfile && step.author.userId === profile.userId

  const allRowActions: StepRowActions = {
    onStepPress: navigation.openStep,
    onJourneyPress: navigation.openJourney,
    onAuthorPress: navigation.openProfile,
    onLinkPress: ({ linkUrl }) => linkUrl && openLink(linkUrl),
    onRelatePress: ({ id }) => openAddStep({ inspiredByStepId: id }),
    onLikePress: toggleLike,
    onSavePress: toggleSave,
    onSharePress: shareStep,
    onMorePress: onStepMenuPress,
  }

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
      return (
        <OwnStepsNotice
          tabId={activeTab}
          onAddStepPress={() => openAddStep()}
          onFindStepsPress={navigation.openDiscoverTab}
          onGoHomePress={navigation.openHomeTab}
        />
      )
    }

    return (
      <EmptyState
        iconName="shoe-prints"
        title={t('profile.view.steps.emptyOther.title')}
        message={t('profile.view.steps.emptyOther.message', { firstName })}
        testID={profileViewTestIds.emptySteps}
      />
    )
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
