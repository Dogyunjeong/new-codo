import type { UserProfile } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { getFirstName } from '../../people/personNames'
import { JourneyNoteCard } from '../JourneyNoteCard'
import { journeyTestIds } from '../journeyTestIds'
import { OwnerFollowButton } from './OwnerFollowButton'

interface WhereTheyAreNowFooterProps {
  owner: UserProfile
  isFollowing: boolean
  isFollowSaving: boolean
  onFollowChange: (isFollowed: boolean) => void
}

/** Below the last step of someone else: their journey goes on, so here is the place to follow. */
export const WhereTheyAreNowFooter: React.FC<WhereTheyAreNowFooterProps> = ({
  owner,
  isFollowing,
  isFollowSaving,
  onFollowChange,
}) => {
  const { t } = useTranslation()

  return (
    <JourneyNoteCard
      title={t('journey.detail.whereTheyAreNow', { name: getFirstName(owner) })}
      testID={journeyTestIds.detail.whereTheyAreNow}
    >
      <View style={styles.followButton}>
        <OwnerFollowButton
          person={owner}
          isFollowing={isFollowing}
          isSaving={isFollowSaving}
          onFollowChange={onFollowChange}
        />
      </View>
    </JourneyNoteCard>
  )
}

const styles = StyleSheet.create({
  followButton: {
    alignSelf: 'flex-start',
  },
})
