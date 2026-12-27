import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { SearchResults } from '../../hooks/discover/loadSearchResults'
import { useOpenDiscoverItem } from '../../hooks/discover/useOpenDiscoverItem'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { searchTestIds } from './discoverTestIds'
import type { PersonListItem, SearchTab } from './discoverTypes'
import { JourneyRow } from './JourneyRow'
import { PersonRow } from './PersonRow'
import { StepDivider } from './StepDivider'
import { StepRow } from './StepRow'

interface SearchResultListProps {
  tab: SearchTab
  results: SearchResults
  onFollowPress: (person: PersonListItem) => void
}

/** Search answers with 20 results per tab at most, so the rows need no virtual list. */
export const SearchResultList: React.FC<SearchResultListProps> = ({
  tab,
  results,
  onFollowPress,
}) => {
  const styles = useThemedStyles(createStyles)
  const { openJourney, openPerson, openStep } = useOpenDiscoverItem()

  switch (tab) {
    case 'journeys':
      return (
        <View style={styles.list}>
          {results.journeys.map(({ journey, owner }) => (
            <JourneyRow
              key={journey.id}
              testID={searchTestIds.journey(journey.id)}
              journey={journey}
              owner={owner}
              onPress={() => openJourney(journey.id)}
            />
          ))}
        </View>
      )
    case 'people':
      return (
        <View style={styles.list}>
          {results.people.map((person) => (
            <PersonRow
              key={person.user.userId}
              testID={searchTestIds.person(person.user.userId)}
              followButtonTestID={searchTestIds.followButton(person.user.userId)}
              person={person}
              onPress={() => openPerson(person.user.userId)}
              onFollowPress={() => onFollowPress(person)}
            />
          ))}
        </View>
      )
    case 'steps':
      return (
        <View>
          {results.steps.map((step, stepIndex) => (
            <View key={step.id}>
              {stepIndex > 0 && <StepDivider />}
              <StepRow
                testID={searchTestIds.step(step.id)}
                step={step}
                onPress={() => openStep(step.id)}
              />
            </View>
          ))}
        </View>
      )
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      paddingVertical: theme.spacing.sm,
    },
  })
