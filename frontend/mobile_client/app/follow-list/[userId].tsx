import { useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { RoutePlaceholder } from '../../src/components/navigation/RoutePlaceholder'

type FollowListParams = {
  userId: string
  tab?: 'followers' | 'following'
}

export default function FollowListRoute() {
  const { t } = useTranslation()
  const { tab } = useLocalSearchParams<FollowListParams>()

  if (tab === 'following') {
    return <RoutePlaceholder title={t('profile.followingTitle')} />
  }

  return <RoutePlaceholder title={t('profile.followersTitle')} />
}
