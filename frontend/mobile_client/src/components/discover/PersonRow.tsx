import type { TFunction } from 'i18next'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { Avatar } from '../common/Avatar'
import type { PersonListItem } from './discoverTypes'
import { FollowButton } from './FollowButton'

export interface PersonRowProps {
  person: PersonListItem
  onPress: () => void
  /** The button shows only with it, and never on the signed-in person's own row. */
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
  const styles = useThemedStyles(createStyles)
  const { user, isMe, isFollowedByMe } = person
  const personLine = getPersonLine(person, t)

  return (
    <View style={styles.row}>
      <CardPressable
        style={styles.person}
        onPress={onPress}
        accessibilityLabel={`${user.displayName}, ${personLine}`}
        accessibilityHint={t('common.cards.openAuthorHint')}
        testID={testID}
      >
        <Avatar src={user.avatarUrl} name={user.displayName} />
        <View style={styles.texts}>
          <Text style={styles.name} numberOfLines={1}>
            {user.displayName}
          </Text>
          <Text style={styles.personLine} numberOfLines={1}>
            {personLine}
          </Text>
        </View>
      </CardPressable>

      {!isMe && (
        <FollowButton
          name={user.displayName}
          isFollowed={isFollowedByMe}
          onPress={onFollowPress}
          testID={followButtonTestID}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: theme.spacing.lg,
    },
    person: {
      flex: 1,
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    texts: {
      flex: 1,
    },
    name: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    personLine: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
