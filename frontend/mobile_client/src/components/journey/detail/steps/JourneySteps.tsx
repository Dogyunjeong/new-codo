import type { StepWithOutcome } from '@base/shared-types'
import React, { type ReactElement, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAddStepModal } from '../../../../contexts/AddStepModalContext'
import { useAuth } from '../../../../contexts/AuthContext'
import { useRelatedStepsSheet } from '../../../../hooks/feed/useRelatedStepsSheet'
import { useStepActions } from '../../../../hooks/feed/useStepActions'
import type { JourneyDetail } from '../../../../hooks/journey/detail/loadJourneyDetail'
import { useJourneyCategoryQuestion } from '../../../../hooks/journey/detail/useJourneyCategoryQuestion'
import type { JourneyDetailController } from '../../../../hooks/journey/detail/useJourneyDetail'
import { useJustAddedStep } from '../../../../hooks/journey/detail/useJustAddedStep'
import { getStepShortText } from '../../../cards/getStepShortText'
import { getFirstName } from '../../../people/personNames'
import { getRelatedStepListItem } from '../../../related-steps/getRelatedStepListItem'
import { RelatedStepsSheet } from '../../../related-steps/RelatedStepsSheet'
import { buildJourneyStepRows } from './buildJourneyStepRows'
import { JourneyCategoryQuestion } from './JourneyCategoryQuestion'
import { JourneyStepList } from './JourneyStepList'
import type { JourneyStepRowActions } from './JourneyStepRowView'
import { OtherJourneyNoSteps } from './OtherJourneyNoSteps'
import { OwnJourneyNoSteps } from './OwnJourneyNoSteps'

interface JourneyStepsProps {
  journeyDetail: JourneyDetailController
  detail: JourneyDetail
  isOwnJourney: boolean
  header: ReactElement
  /** Stands below the last step of someone else's journey */
  footer?: ReactElement
  onStepMenuPress: (step: StepWithOutcome) => void
}

/** A journey as post cards, from its first step down to its latest */
export const JourneySteps: React.FC<JourneyStepsProps> = ({
  journeyDetail,
  detail,
  isOwnJourney,
  header,
  footer,
  onStepMenuPress,
}) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { showModal } = useAddStepModal()
  const stepActions = useStepActions()
  const relatedStepsSheet = useRelatedStepsSheet()
  const { openRelatedSteps } = relatedStepsSheet
  const [isUnfolded, setIsUnfolded] = useState(false)
  const { journey, owner, steps } = detail

  const { justAddedStepId, isJustAddedFirstStep } = useJustAddedStep(
    journey.id,
    steps,
    journeyDetail.reload,
  )
  const categoryQuestion = useJourneyCategoryQuestion({
    journey,
    isJustAddedFirstStep,
    onSaved: journeyDetail.reload,
  })

  const rows = useMemo(
    () => buildJourneyStepRows(steps, { isUnfolded, justAddedStepId }),
    [steps, isUnfolded, justAddedStepId],
  )
  const toggleFold = useCallback(() => setIsUnfolded((wasUnfolded) => !wasUnfolded), [])
  const rowActions = useMemo<JourneyStepRowActions>(
    () => ({ stepActions, openStepMenu: onStepMenuPress, openRelatedSteps, toggleFold }),
    [stepActions, onStepMenuPress, openRelatedSteps, toggleFold],
  )

  const relatedSteps = relatedStepsSheet.relatedSteps.map((step) =>
    getRelatedStepListItem(
      step,
      getStepShortText({ text: step.content, hasPhotos: step.photoUrls.length > 0 }, t),
    ),
  )

  const noSteps = isOwnJourney ? (
    <OwnJourneyNoSteps onAddStepPress={() => showModal({ journeyId: journey.id })} />
  ) : (
    <OtherJourneyNoSteps ownerFirstName={owner ? getFirstName(owner) : ''} />
  )
  // Only asked in the viewer's own journey, which has no footer
  const belowSteps = categoryQuestion.isAsked ? (
    <JourneyCategoryQuestion
      isSaving={categoryQuestion.isSaving}
      onCategoryPress={(category) => void categoryQuestion.chooseCategory(category)}
      onNotNowPress={categoryQuestion.dismiss}
    />
  ) : (
    footer
  )

  return (
    <>
      <JourneyStepList
        rows={rows}
        isOwnJourney={isOwnJourney}
        viewerId={user?.userId}
        rowActions={rowActions}
        justAddedStepId={justAddedStepId}
        aboveSteps={header}
        belowSteps={belowSteps}
        noSteps={noSteps}
        isRefreshing={journeyDetail.isRefreshing}
        onRefresh={journeyDetail.refresh}
      />
      <RelatedStepsSheet
        isVisible={relatedStepsSheet.isOpen}
        relatedSteps={relatedSteps}
        isLoading={relatedStepsSheet.isLoading}
        hasFailed={relatedStepsSheet.hasFailed}
        onRetry={relatedStepsSheet.reloadRelatedSteps}
        onStepPress={stepActions.openStep}
        onClose={relatedStepsSheet.closeRelatedSteps}
      />
    </>
  )
}
