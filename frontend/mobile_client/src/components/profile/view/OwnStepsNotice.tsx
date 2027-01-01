import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { ProfileTabId } from '../../../hooks/profile/profileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { EmptyState } from '../../common/EmptyState'
import { profileViewTestIds } from './profileViewTestIds'

interface OwnStepsNoticeProps {
  tabId: ProfileTabId
}

const NOTICES = {
  mySteps: { textKey: 'emptyMySteps', iconName: 'shoe-prints' },
  saved: { textKey: 'emptySaved', iconName: 'bookmark' },
  related: { textKey: 'emptyRelated', iconName: 'link' },
} as const

/** What an empty tab of your own profile says, and the way to fill it. */
export const OwnStepsNotice: React.FC<OwnStepsNoticeProps> = ({ tabId }) => {
  const { t } = useTranslation()
  const { showModal: openAddStep } = useAddStepModal()
  const { openDiscoverTab, openHomeTab } = useProfileNavigation()
  const { textKey, iconName } = NOTICES[tabId]
  const actions: Record<ProfileTabId, () => void> = {
    mySteps: () => openAddStep(),
    saved: openDiscoverTab,
    related: openHomeTab,
  }

  return (
    <EmptyState
      iconName={iconName}
      title={t(`profile.view.steps.${textKey}.title`)}
      message={t(`profile.view.steps.${textKey}.message`)}
      actionLabel={t(`profile.view.steps.${textKey}.action`)}
      onActionPress={actions[tabId]}
      testID={profileViewTestIds.emptySteps}
    />
  )
}
