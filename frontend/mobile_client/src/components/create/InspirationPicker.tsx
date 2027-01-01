import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useInspirationSearch } from '../../hooks/create/useInspirationSearch'
import { useIsKeyboardVisible } from '../../hooks/useIsKeyboardVisible'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getInspirationPickerMinHeight } from './inspirationPickerHeight'
import { InspirationResults } from './InspirationResults'
import { InspirationSearchField } from './InspirationSearchField'

interface InspirationPickerProps {
  onSelect: (step: StepDetails) => void
}

/** What is inside the sheet. It mounts with every opening, so each one starts without a search. */
export const InspirationPicker: React.FC<InspirationPickerProps> = ({ onSelect }) => {
  const styles = useThemedStyles(createStyles)
  const { height: screenHeight } = useWindowDimensions()
  const isKeyboardVisible = useIsKeyboardVisible()
  const { searchText, setSearchText, isSearching, steps, isLoading, hasFailed, retry } =
    useInspirationSearch()
  // One height for every state, so the search field stays put while results change.
  const minHeight = getInspirationPickerMinHeight({ screenHeight, isKeyboardVisible })

  return (
    <View style={{ minHeight }}>
      <View style={styles.search}>
        <InspirationSearchField searchText={searchText} onChangeSearchText={setSearchText} />
      </View>

      <InspirationResults
        steps={steps}
        isLoading={isLoading}
        hasFailed={hasFailed}
        isSearching={isSearching}
        onRetry={retry}
        onSelect={onSelect}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    search: {
      marginHorizontal: theme.spacing.lg,
      marginTop: theme.spacing.xs,
      marginBottom: theme.spacing.lg,
    },
  })
