import { useRouter } from 'expo-router'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import type { JourneyDetail } from '../../../hooks/journey/detail/loadJourneyDetail'
import type { JourneyDetailController } from '../../../hooks/journey/detail/useJourneyDetail'
import { useJourneySharing } from '../../../hooks/journey/detail/useJourneySharing'
import { EmptyState } from '../../common/EmptyState'
import { journeyTestIds } from '../journeyTestIds'
import { DeleteJourneyDialog } from './DeleteJourneyDialog'
import { JourneyAddStepFooter } from './JourneyAddStepFooter'
import { JourneyDetailFrame } from './JourneyDetailFrame'
import { JourneyHeaderButton } from './JourneyHeaderButton'
import { JourneyMenu } from './JourneyMenu'
import { JourneyOwnerRow } from './JourneyOwnerRow'
import { JourneyTimeline } from './JourneyTimeline'

interface OwnJourneyDetailProps {
  detail: JourneyDetail
  journeyDetail: JourneyDetailController
  onBackPress: () => void
}

/** The viewer's own journey: add steps, edit, share and delete. */
export const OwnJourneyDetail: React.FC<OwnJourneyDetailProps> = ({
  detail,
  journeyDetail,
  onBackPress,
}) => {
  const { t } = useTranslation()
  const router = useRouter()
  const { showModal } = useAddStepModal()
  const { journey, owner, steps } = detail
  const { shareJourney } = useJourneySharing(journey)
  const [isMenuVisible, setIsMenuVisible] = useState(false)
  const [isDeleteDialogVisible, setIsDeleteDialogVisible] = useState(false)

  const handleAddStepPress = () => showModal({ journeyId: journey.id })

  const handleEditPress = () =>
    router.push({ pathname: '/journey-form', params: { journeyId: journey.id } })

  return (
    <JourneyDetailFrame
      onBackPress={onBackPress}
      headerAction={
        <JourneyHeaderButton
          iconName="ellipsis-vertical"
          accessibilityLabel={t('journey.detail.menu.openLabel')}
          onPress={() => setIsMenuVisible(true)}
          testID={journeyTestIds.detail.menuButton}
        />
      }
    >
      <JourneyTimeline
        detail={detail}
        journeyDetail={journeyDetail}
        areStepsOwn
        ownerRow={
          owner && <JourneyOwnerRow owner={owner} onPress={() => router.dismissTo('/profile')} />
        }
        noStepsNotice={
          <EmptyState
            testID={journeyTestIds.detail.noSteps}
            iconName="door-open"
            title={t('journey.detail.noSteps.title')}
            message={t('journey.detail.noSteps.ownMessage')}
            actionLabel={t('journey.detail.addStep')}
            onActionPress={handleAddStepPress}
          />
        }
      />
      {steps.length > 0 && <JourneyAddStepFooter onAddStepPress={handleAddStepPress} />}
      <JourneyMenu
        isVisible={isMenuVisible}
        onClose={() => setIsMenuVisible(false)}
        onEditPress={handleEditPress}
        onSharePress={journeyDetail.isShareable ? shareJourney : undefined}
        onDeletePress={() => setIsDeleteDialogVisible(true)}
      />
      <DeleteJourneyDialog
        isVisible={isDeleteDialogVisible}
        journey={journey}
        stepsCount={steps.length}
        onClose={() => setIsDeleteDialogVisible(false)}
        onDeleteFailed={journeyDetail.reload}
      />
    </JourneyDetailFrame>
  )
}
