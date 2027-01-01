import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useFollowToggle } from '../../hooks/discover/useFollowToggle'
import { useOpenDiscoverItem } from '../../hooks/discover/useOpenDiscoverItem'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { DiscoverSectionTitle } from './DiscoverSectionTitle'
import { discoverTestIds } from './discoverTestIds'
import type { PersonListItem } from './discoverTypes'
import { PersonRow } from './PersonRow'

interface PeopleToFollowProps {
  loadedPeople: PersonListItem[]
  hasBandAbove: boolean
}

/** Someone just followed stays in the list until the next refresh, so it can be undone. */
export const PeopleToFollow: React.FC<PeopleToFollowProps> = ({ loadedPeople, hasBandAbove }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { openPerson } = useOpenDiscoverItem()
  const { people, onFollowPress, unfollowDialog } = useFollowToggle(loadedPeople)

  return (
    <View>
      <DiscoverSectionTitle title={t('discover.sections.people')} hasBandAbove={hasBandAbove} />
      <View style={styles.rows}>
        {people.map((person) => (
          <PersonRow
            key={person.user.userId}
            testID={discoverTestIds.person(person.user.userId)}
            followButtonTestID={discoverTestIds.followButton(person.user.userId)}
            person={person}
            onPress={() => openPerson(person.user.userId)}
            onFollowPress={() => onFollowPress(person)}
          />
        ))}
      </View>
      <ConfirmDialog {...unfollowDialog} />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    rows: {
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.md,
    },
  })
