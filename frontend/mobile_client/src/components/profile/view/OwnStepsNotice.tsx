import React from 'react'
import { useTranslation } from 'react-i18next'
import { ProfileTabId } from '../../../hooks/profile/profileData'
import { EmptyState } from '../../common'
import { profileViewTestIds } from './profileViewTestIds'

interface OwnStepsNoticeProps {
  tabId: ProfileTabId
  onAddStepPress: () => void
  onFindStepsPress: () => void
  onGoHomePress: () => void
}

const NOTICES = {
  mySteps: { textKey: 'emptyMySteps', iconName: 'shoe-prints' },
  saved: { textKey: 'emptySaved', iconName: 'bookmark' },
  related: { textKey: 'emptyRelated', iconName: 'link' },
} as const

/** What an empty tab of your own profile says, and the way to fill it. */
export const OwnStepsNotice: React.FC<OwnStepsNoticeProps> = ({
  tabId,
  onAddStepPress,
  onFindStepsPress,
  onGoHomePress,
}) => {
  const { t } = useTranslation()
  const { textKey, iconName } = NOTICES[tabId]
  const actions: Record<ProfileTabId, () => void> = {
    mySteps: onAddStepPress,
    saved: onFindStepsPress,
    related: onGoHomePress,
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
