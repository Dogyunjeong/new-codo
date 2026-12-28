import { useRouter } from 'expo-router'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { JourneyDetail } from '../../../hooks/journey/detail/loadJourneyDetail'
import type { JourneyDetailController } from '../../../hooks/journey/detail/useJourneyDetail'
import { useJourneySharing } from '../../../hooks/journey/detail/useJourneySharing'
import { getPersonName } from '../../feed/personNames'
import { JourneyDetailFrame } from './JourneyDetailFrame'
import { JourneyLineWithStepMenu } from './JourneyLineWithStepMenu'
import { JourneyMenu } from './JourneyMenu'
import { JourneyMenuButton } from './JourneyMenuButton'
import { JourneySummaryHeader } from './JourneySummaryHeader'
import { WhereTheyAreNowFooter } from './WhereTheyAreNowFooter'

interface OtherJourneyDetailProps {
  detail: JourneyDetail
  journeyDetail: JourneyDetailController
  onBackPress: () => void
}

/** Someone else's journey, which is always public: share it and follow its owner. */
export const OtherJourneyDetail: React.FC<OtherJourneyDetailProps> = ({
  detail,
  journeyDetail,
  onBackPress,
}) => {
  const { t } = useTranslation()
  const router = useRouter()
  const { journey, owner, isFollowingOwner, steps } = detail
  const { shareJourney } = useJourneySharing(journey)
  const [isMenuVisible, setIsMenuVisible] = useState(false)

  const ownerLink = owner
    ? {
        onPress: () =>
          router.push({ pathname: '/user/[userId]', params: { userId: owner.userId } }),
        accessibilityHint: t('journey.detail.openProfileHint'),
        avatar: { url: owner.avatarUrl },
      }
    : undefined

  const footer =
    owner && steps.length > 0 ? (
      <WhereTheyAreNowFooter
        owner={owner}
        isFollowing={isFollowingOwner}
        isFollowSaving={journeyDetail.isFollowSaving(owner.userId)}
        onFollowChange={(isFollowed) => journeyDetail.setOwnerFollowed(owner, isFollowed)}
      />
    ) : undefined

  return (
    <JourneyDetailFrame
      title={owner ? getPersonName(owner) : undefined}
      titleLink={ownerLink}
      onBackPress={onBackPress}
      headerAction={
        journeyDetail.isShareable && <JourneyMenuButton onPress={() => setIsMenuVisible(true)} />
      }
    >
      <JourneyLineWithStepMenu
        detail={detail}
        journeyDetail={journeyDetail}
        isOwnJourney={false}
        header={<JourneySummaryHeader journey={journey} steps={steps} />}
        footer={footer}
      />
      <JourneyMenu
        isVisible={isMenuVisible}
        onClose={() => setIsMenuVisible(false)}
        onSharePress={shareJourney}
      />
    </JourneyDetailFrame>
  )
}
