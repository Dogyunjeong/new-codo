import React from 'react'
import { useTranslation } from 'react-i18next'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { EmptyState } from '../../common/EmptyState'
import { FollowListTab } from './followListTypes'

interface FollowListEmptyProps {
  tab: FollowListTab
  isOwnList: boolean
}

const ICON_NAMES: Record<FollowListTab, string> = {
  following: 'user-plus',
  followers: 'user-group',
}

export const FollowListEmpty: React.FC<FollowListEmptyProps> = ({ tab, isOwnList }) => {
  const { t } = useTranslation()
  const { openDiscoverTab } = useProfileNavigation()
  const iconName = ICON_NAMES[tab]

  if (!isOwnList) {
    return (
      <EmptyState
        iconName={iconName}
        title={t(
          tab === 'following'
            ? 'profile.follow.list.emptyFollowing'
            : 'profile.follow.list.emptyFollowers',
        )}
      />
    )
  }

  if (tab === 'followers') {
    return (
      <EmptyState
        iconName={iconName}
        title={t('profile.follow.list.emptyOwnFollowers.title')}
        message={t('profile.follow.list.emptyOwnFollowers.message')}
      />
    )
  }

  return (
    <EmptyState
      iconName={iconName}
      title={t('profile.follow.list.emptyOwnFollowing.title')}
      message={t('profile.follow.list.emptyOwnFollowing.message')}
      actionLabel={t('profile.follow.list.emptyOwnFollowing.action')}
      onActionPress={openDiscoverTab}
    />
  )
}
