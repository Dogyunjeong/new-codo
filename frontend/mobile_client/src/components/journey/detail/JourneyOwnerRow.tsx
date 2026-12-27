import type { UserProfile } from '@base/shared-types'
import React, { ReactNode } from 'react'
import { PersonLinkRow } from '../../people/PersonLinkRow'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyOwnerRowProps {
  owner: UserProfile
  onPress: () => void
  followButton?: ReactNode
}

export const JourneyOwnerRow: React.FC<JourneyOwnerRowProps> = ({
  owner,
  onPress,
  followButton,
}) => (
  <PersonLinkRow
    name={owner.displayName}
    detail={`@${owner.username}`}
    avatarUrl={owner.avatarUrl}
    onPress={onPress}
    testID={journeyTestIds.detail.ownerRow}
    followButton={followButton}
  />
)
