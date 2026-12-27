import type { JourneyCategory } from '@base/shared-types'
import { useRouter } from 'expo-router'
import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ConfirmDialog } from '../src/components/common/ConfirmDialog'
import { SearchAnnouncement } from '../src/components/discover/SearchAnnouncement'
import { SearchBar } from '../src/components/discover/SearchBar'
import { SearchContent } from '../src/components/discover/SearchContent'
import { SearchTabs } from '../src/components/discover/SearchTabs'
import { Theme } from '../src/constants/theme'
import { useSearch } from '../src/hooks/discover/useSearch'
import { useSearchFollows } from '../src/hooks/discover/useSearchFollows'
import { useThemedStyles } from '../src/hooks/useThemedStyles'

export default function SearchScreen() {
  const router = useRouter()
  const styles = useThemedStyles(createStyles)
  const search = useSearch()
  const { searchText, activeTab } = search
  // Kept here and not in the People tab, so follows survive switching tabs.
  const { searchState, onFollowPress, unfollowDialog } = useSearchFollows(search.searchState)

  const handleCancelPress = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    // A link opened directly in the browser has no earlier screen.
    router.replace('/(tabs)/discover')
  }

  const handleCategoryPress = (category: JourneyCategory) =>
    router.dismissTo({ pathname: '/(tabs)/discover', params: { category } })

  return (
    <SafeAreaView style={styles.screen}>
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
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
