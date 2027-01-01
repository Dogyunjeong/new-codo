import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFollowLists } from '../../../hooks/profile/useFollowLists'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { useGoBackOr } from '../../../hooks/useGoBackOr'
import { EmptyState } from '../../common/EmptyState'
import { ErrorState } from '../../common/ErrorState'
import { ScreenHeader } from '../../common/ScreenHeader'
import { ScreenFrame } from '../../common/ScreenFrame'
import { getOtherPersonsPeople, getOwnPeople } from './followListPeople'
import { FollowListSkeleton } from './FollowListSkeleton'
import { FollowListTabs } from './FollowListTabs'
import { FollowListTab } from './followListTypes'
import { FollowPeopleList } from './FollowPeopleList'
import { followTestIds } from './followTestIds'

interface FollowListScreenProps {
  userId: string
  initialTab: FollowListTab
}

export const FollowListScreen: React.FC<FollowListScreenProps> = ({ userId, initialTab }) => {
  const { t } = useTranslation()
  const { openHomeTab } = useProfileNavigation()
  const [activeTab, setActiveTab] = useState(initialTab)
  const { status, lists, ownUserId, isOwnList, isRefreshing, refresh, retry } =
    useFollowLists(userId)

  const getShownPeople = isOwnList ? getOwnPeople : getOtherPersonsPeople
  const shownPeople = lists && getShownPeople(lists)

  const title = lists
    ? t('profile.follow.list.username', { username: lists.username })
    : t('profile.follow.list.fallbackTitle')

  const handleBackPress = useGoBackOr('/')

  const renderPeople = () => {
    if (status === 'error') {
      return <ErrorState title={t('profile.follow.list.loadError')} onRetry={retry} />
    }

    if (!lists || !shownPeople) {
      return <FollowListSkeleton />
    }

    // The key starts the other tab's list at its top.
    return (
      <FollowPeopleList
        key={activeTab}
        tab={activeTab}
        people={shownPeople.people[activeTab]}
        followedUserIds={lists.followedUserIds}
        ownUserId={ownUserId}
        isOwnList={isOwnList}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
      />
    )
  }

  if (status === 'notFound') {
    return (
      <ScreenFrame>
        <ScreenHeader testID={followTestIds.listHeader} title={title} onBackPress={handleBackPress} />
        <EmptyState
          title={t('profile.follow.list.notFound.title')}
          message={t('profile.follow.list.notFound.message')}
          actionLabel={t('common.actions.goHome')}
          onActionPress={openHomeTab}
        />
      </ScreenFrame>
    )
  }

  return (
    <ScreenFrame>
      <ScreenHeader testID={followTestIds.listHeader} title={title} onBackPress={handleBackPress} />
      <FollowListTabs
        activeTab={activeTab}
        onTabPress={setActiveTab}
        totals={shownPeople && shownPeople.totals}
      />
      {renderPeople()}
    </ScreenFrame>
  )
}
