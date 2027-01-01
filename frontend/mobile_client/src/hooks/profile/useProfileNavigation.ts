import { useRouter, useSegments } from 'expo-router'

type TabHref = '/(tabs)' | '/(tabs)/discover' | '/(tabs)/journey' | '/(tabs)/profile'

/** Where the parts of the profile screens lead. */
export const useProfileNavigation = () => {
  const router = useRouter()
  const [rootSegment] = useSegments()

  const openTab = (tabHref: TabHref) => {
    if (rootSegment === '(tabs)') {
      router.navigate(tabHref)
      return
    }

    // This screen lies on top of the tabs: go back to them, because `navigate`
    // would open a second set. Inside the tabs `dismissTo` does nothing.
    router.dismissTo(tabHref)
  }

  return {
    openEditProfile: () => router.push('/edit-profile'),
    openSettings: () => router.push('/settings'),
    openNewJourney: () => router.push('/journey-form'),
    openFollowList: (userId: string, tab: 'following' | 'followers') =>
      router.push({ pathname: '/follow-list/[userId]', params: { userId, tab } }),
    openStep: (stepId: string) =>
      router.push({ pathname: '/step/[stepId]', params: { stepId } }),
    openJourney: (journeyId: string) =>
      router.push({ pathname: '/journey/[journeyId]', params: { journeyId } }),
    openProfile: (userId: string) =>
      router.push({ pathname: '/user/[userId]', params: { userId } }),
    openHomeTab: () => openTab('/(tabs)'),
    openDiscoverTab: () => openTab('/(tabs)/discover'),
    openMyJourneyTab: () => openTab('/(tabs)/journey'),
    openOwnProfileTab: () => openTab('/(tabs)/profile'),
  }
}
