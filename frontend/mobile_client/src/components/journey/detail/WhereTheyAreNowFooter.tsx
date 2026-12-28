import type { UserProfile } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { getFirstName } from '../../feed/personNames'
import { LineRow } from '../../line'
import { journeyTestIds } from '../journeyTestIds'
import { OwnerFollowButton } from './OwnerFollowButton'

interface WhereTheyAreNowFooterProps {
  owner: UserProfile
  isFollowing: boolean
  isFollowSaving: boolean
  onFollowChange: (isFollowed: boolean) => void
}

/** The open end of someone else's line: their journey goes on, so here is the place to follow. */
export const WhereTheyAreNowFooter: React.FC<WhereTheyAreNowFooterProps> = ({
  owner,
  isFollowing,
  isFollowSaving,
  onFollowChange,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <LineRow
      position="middle"
      leaves="open"
      contentStyle={styles.content}
      testID={journeyTestIds.detail.whereTheyAreNow}
    >
      <Text style={styles.message}>
        {t('journey.detail.whereTheyAreNow', { name: getFirstName(owner) })}
      </Text>
      <View style={styles.followButton}>
        <OwnerFollowButton
          person={owner}
          isFollowing={isFollowing}
          isSaving={isFollowSaving}
          onFollowChange={onFollowChange}
        />
      </View>
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingTop: 12,
      paddingBottom: theme.spacing.xl,
    },
    message: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
    followButton: {
      alignSelf: 'flex-start',
      marginTop: 12,
    },
  })
