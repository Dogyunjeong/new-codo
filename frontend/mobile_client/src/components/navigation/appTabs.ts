import { testIds } from '../../constants/testIds'

export interface AppTab {
  /** The file name of the tab in app/(tabs) */
  routeName: 'index' | 'discover' | 'journey' | 'profile'
  labelKey:
    | 'common.tabs.home'
    | 'common.tabs.discover'
    | 'common.tabs.myJourney'
    | 'common.tabs.profile'
  iconName: 'house' | 'compass' | 'map' | 'user'
  testID: string
}

export const TABS_BEFORE_ADD_STEP: AppTab[] = [
  {
    routeName: 'index',
    labelKey: 'common.tabs.home',
    iconName: 'house',
    testID: testIds.navigation.homeTab,
  },
  {
    routeName: 'discover',
    labelKey: 'common.tabs.discover',
    iconName: 'compass',
    testID: testIds.navigation.discoverTab,
  },
]

export const TABS_AFTER_ADD_STEP: AppTab[] = [
  {
    routeName: 'journey',
    labelKey: 'common.tabs.myJourney',
    iconName: 'map',
    testID: testIds.navigation.journeyTab,
  },
  {
    routeName: 'profile',
    labelKey: 'common.tabs.profile',
    iconName: 'user',
    testID: testIds.navigation.profileTab,
  },
]
