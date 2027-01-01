import type { JourneyCategory } from '@base/shared-types'
import { useRouter } from 'expo-router'
import { ScrollView } from 'react-native'
import { ConfirmDialog } from '../src/components/common/ConfirmDialog'
import { ScreenFrame } from '../src/components/common/ScreenFrame'
import { SearchAnnouncement } from '../src/components/discover/SearchAnnouncement'
import { SearchBar } from '../src/components/discover/SearchBar'
import { SearchContent } from '../src/components/discover/SearchContent'
import { SearchTabs } from '../src/components/discover/SearchTabs'
import { useSearch } from '../src/hooks/discover/useSearch'
import { useSearchFollows } from '../src/hooks/discover/useSearchFollows'
import { useGoBackOr } from '../src/hooks/useGoBackOr'

export default function SearchScreen() {
  const router = useRouter()
  const search = useSearch()
  const { searchText, activeTab } = search
  // Kept here and not in the People tab, so follows survive switching tabs.
  const { searchState, onFollowPress, unfollowDialog } = useSearchFollows(search.searchState)

  const handleCancelPress = useGoBackOr('/(tabs)/discover')

  const handleCategoryPress = (category: JourneyCategory) =>
    router.dismissTo({ pathname: '/(tabs)/discover', params: { category } })

  return (
    <ScreenFrame>
      <SearchBar
        text={search.inputText}
        onChangeText={search.changeInputText}
        onSubmit={search.searchNow}
        onCancelPress={handleCancelPress}
      />
      {searchState.status !== 'start' && (
        <SearchTabs activeTab={activeTab} onTabPress={search.setActiveTab} />
      )}
      <SearchAnnouncement searchState={searchState} searchText={searchText} tab={activeTab} />
      <ScrollView
        // A new list starts at its top.
        key={`${activeTab}-${searchState.status}`}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        <SearchContent
          searchState={searchState}
          searchText={searchText}
          tab={activeTab}
          onCategoryPress={handleCategoryPress}
          onFollowPress={onFollowPress}
          onRetryPress={search.retrySearch}
        />
      </ScrollView>
      <ConfirmDialog {...unfollowDialog} />
    </ScreenFrame>
  )
}
