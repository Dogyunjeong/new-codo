import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import type { JourneyDetail } from '../../../hooks/journey/detail/loadJourneyDetail'
import type { JourneyDetailController } from '../../../hooks/journey/detail/useJourneyDetail'
import { useJourneySharing } from '../../../hooks/journey/detail/useJourneySharing'
import { EmptyState } from '../../common/EmptyState'
import { getFirstName } from '../../feed/personNames'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyDetailFrame } from './JourneyDetailFrame'
import { JourneyHeaderButton } from './JourneyHeaderButton'
import { JourneyOwnerRow } from './JourneyOwnerRow'
import { JourneyTimeline } from './JourneyTimeline'
import { OwnerFollowButton } from './OwnerFollowButton'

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
  const { journey, owner, isFollowingOwner } = detail
  const { shareJourney } = useJourneySharing(journey)
  const noStepsMessage = owner
    ? t('journey.detail.noSteps.otherMessage', { name: getFirstName(owner) })
    : t('journey.detail.noSteps.otherMessageWithoutName')

  return (
    <JourneyDetailFrame
      onBackPress={onBackPress}
      headerAction={
        journeyDetail.isShareable && (
          <JourneyHeaderButton
            iconName="share-nodes"
            accessibilityLabel={t('journey.detail.share.journeyLabel')}
            onPress={shareJourney}
            testID={journeyTestIds.detail.shareButton}
          />
        )
      }
    >
      <JourneyTimeline
        detail={detail}
        journeyDetail={journeyDetail}
        areStepsOwn={false}
        ownerRow={
          owner && (
            <JourneyOwnerRow
              owner={owner}
              onPress={() =>
                router.push({ pathname: '/user/[userId]', params: { userId: owner.userId } })
              }
              followButton={
                <OwnerFollowButton
                  person={owner}
                  isFollowing={isFollowingOwner}
                  isSaving={journeyDetail.isFollowSaving(owner.userId)}
                  onFollowChange={(isFollowed) => journeyDetail.setOwnerFollowed(owner, isFollowed)}
                />
              }
            />
          )
        }
        noStepsNotice={
          <EmptyState
            testID={journeyTestIds.detail.noSteps}
            iconName="door-open"
            title={t('journey.detail.noSteps.title')}
            message={noStepsMessage}
          />
        }
      />
    </JourneyDetailFrame>
  )
}
