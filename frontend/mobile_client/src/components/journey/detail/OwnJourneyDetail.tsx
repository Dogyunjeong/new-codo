import { useRouter } from 'expo-router'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import type { JourneyDetail } from '../../../hooks/journey/detail/loadJourneyDetail'
import type { JourneyDetailController } from '../../../hooks/journey/detail/useJourneyDetail'
import { useJourneySharing } from '../../../hooks/journey/detail/useJourneySharing'
import { DeleteJourneyDialog } from './DeleteJourneyDialog'
import { JourneyDetailFrame } from './JourneyDetailFrame'
import { JourneyLineWithStepMenu } from './JourneyLineWithStepMenu'
import { JourneyMenu } from './JourneyMenu'
import { JourneyMenuButton } from './JourneyMenuButton'
import { JourneySummaryHeader } from './JourneySummaryHeader'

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
  const { journey, steps } = detail
  const { shareJourney } = useJourneySharing(journey)
  const [isMenuVisible, setIsMenuVisible] = useState(false)
  const [isDeleteDialogVisible, setIsDeleteDialogVisible] = useState(false)

  const handleAddStepPress = () => showModal({ journeyId: journey.id })

  const handleEditPress = () =>
    router.push({ pathname: '/journey-form', params: { journeyId: journey.id } })

  return (
    <JourneyDetailFrame
      title={t('journey.detail.ownScreenTitle')}
      onBackPress={onBackPress}
      headerAction={<JourneyMenuButton onPress={() => setIsMenuVisible(true)} />}
    >
      <JourneyLineWithStepMenu
        detail={detail}
        journeyDetail={journeyDetail}
        isOwnJourney
        header={
          <JourneySummaryHeader
            journey={journey}
            steps={steps}
            onAddStepPress={handleAddStepPress}
          />
        }
      />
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
