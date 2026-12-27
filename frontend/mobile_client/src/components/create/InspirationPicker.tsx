import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useInspirationSearch } from '../../hooks/create/useInspirationSearch'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { InspirationResults } from './InspirationResults'
import { InspirationSearchField } from './InspirationSearchField'

interface InspirationPickerProps {
  onSelect: (step: StepDetails) => void
}

/** The sheet is 720 high, and its title row takes 52 of that. */
const PICKER_HEIGHT = 720 - 52
const PICKER_MAX_SCREEN_SHARE = 0.75

/** What is inside the sheet. It mounts with every opening, so each one starts without a search. */
export const InspirationPicker: React.FC<InspirationPickerProps> = ({ onSelect }) => {
  const styles = useThemedStyles(createStyles)
  const { height: screenHeight } = useWindowDimensions()
  const { searchText, setSearchText, isSearching, steps, isLoading, hasFailed, retry } =
    useInspirationSearch()
  // One height for every state, so the search field stays put while results change.
  const minHeight = Math.min(PICKER_HEIGHT, screenHeight * PICKER_MAX_SCREEN_SHARE)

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
