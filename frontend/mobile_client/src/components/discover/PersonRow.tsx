import type { TFunction } from 'i18next'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { PersonLinkRow } from '../people/PersonLinkRow'
import type { PersonListItem } from './discoverTypes'
import { FollowToggleButton } from './FollowToggleButton'

interface PersonRowProps {
  person: PersonListItem
  onPress: () => void
  /** The button never shows on the signed-in person's own row. */
  onFollowPress: () => void
  testID: string
  followButtonTestID: string
}

/** "@career_coach_mike • Career" */
const getPersonLine = ({ user, isMe, newestJourneyCategory }: PersonListItem, t: TFunction) => {
  if (isMe) {
    return t('discover.personLineYou', { username: user.username })
  }

  if (newestJourneyCategory) {
    return t('discover.personLineWithCategory', {
      username: user.username,
      category: t(`common.categories.${newestJourneyCategory}`),
    })
  }

  return t('discover.personLine', { username: user.username })
}

export const PersonRow: React.FC<PersonRowProps> = ({
  person,
  onPress,
  onFollowPress,
  testID,
  followButtonTestID,
}) => {
  const { t } = useTranslation()
  const { user, isMe, isFollowedByMe } = person

  return (
    <PersonLinkRow
      name={user.displayName}
      detail={getPersonLine(person, t)}
      avatarUrl={user.avatarUrl}
      onPress={onPress}
      testID={testID}
      followButton={
        !isMe && (
          <FollowToggleButton
            name={user.displayName}
            isFollowed={isFollowedByMe}
            onPress={onFollowPress}
            testID={followButtonTestID}
          />
        )
      }
    />
  )
}
