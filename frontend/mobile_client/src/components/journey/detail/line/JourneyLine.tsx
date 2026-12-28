import type { JourneyLineStep } from '@base/shared-types'
import React, { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, type ListRenderItemInfo, RefreshControl, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAddStepModal } from '../../../../contexts/AddStepModalContext'
import { useAuth } from '../../../../contexts/AuthContext'
import { useStepNavigation } from '../../../../hooks/feed/useStepNavigation'
import type { JourneyDetail } from '../../../../hooks/journey/detail/loadJourneyDetail'
import { useJourneyCategoryQuestion } from '../../../../hooks/journey/detail/useJourneyCategoryQuestion'
import type { JourneyDetailController } from '../../../../hooks/journey/detail/useJourneyDetail'
import { useJustAddedStep } from '../../../../hooks/journey/detail/useJustAddedStep'
import { useTheme } from '../../../../hooks/useTheme'
import { getFirstName } from '../../../feed/personNames'
import { RelatedStepsSheet } from '../../../related-steps'
import { buildJourneyLineRows } from './buildJourneyLineRows'
import type { JourneyLineReader } from './journeyLineReader'
import type { JourneyLineRow } from './journeyLineRowTypes'
import { type JourneyLineRowActions, JourneyLineRowView } from './JourneyLineRowView'
import { journeyLineTestIds } from './journeyLineTestIds'
import { JourneyOtherNoSteps } from './JourneyOtherNoSteps'
import { JourneyOwnLineEnd } from './JourneyOwnLineEnd'
import { JourneyOwnNoSteps } from './JourneyOwnNoSteps'
import { useRelatedSteps } from './useRelatedSteps'
import { useScrollToJustAddedStep } from './useScrollToJustAddedStep'

interface JourneyLineProps {
  controller: JourneyDetailController
  detail: JourneyDetail
  isOwnJourney: boolean
  header: React.ReactElement
  /** Stands below the last step of someone else's journey */
  footer?: React.ReactElement
  onStepMenuPress: (step: JourneyLineStep) => void
}

/** A journey as one line, from its first step down to its latest */
export const JourneyLine: React.FC<JourneyLineProps> = ({
  controller,
  detail,
  isOwnJourney,
  header,
  footer,
  onStepMenuPress,
}) => {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const { user } = useAuth()
  const { showModal } = useAddStepModal()
  const { openStep } = useStepNavigation()
  const relatedSteps = useRelatedSteps()
  const { open: openRelatedSteps } = relatedSteps
  const [isUnfolded, setIsUnfolded] = useState(false)
  const { journey, owner, steps } = detail
  const lastStep = steps.at(-1)

  const { justAddedStepId, isJustAddedFirstStep } = useJustAddedStep(
    journey.id,
    steps,
    controller.reload
  )
  const categoryQuestion = useJourneyCategoryQuestion({
    journey,
    isJustAddedFirstStep,
    onSaved: controller.reload,
  })

  const isLineContinued = isOwnJourney || footer !== undefined
  const rows = useMemo(
    () => buildJourneyLineRows(steps, { isUnfolded, justAddedStepId, isLineContinued }),
    [steps, isUnfolded, justAddedStepId, isLineContinued]
  )
  const { listRef, handleScrollToIndexFailed } = useScrollToJustAddedStep(rows, justAddedStepId)

  const ownerOrAuthor = owner ?? lastStep?.author
  const ownerFirstName = ownerOrAuthor ? getFirstName(ownerOrAuthor) : ''
  const viewerId = user?.userId
  const reader = useMemo<JourneyLineReader>(
    () => ({ isOwnJourney, viewerId, ownerFirstName }),
    [isOwnJourney, viewerId, ownerFirstName]
  )

  const toggleFold = useCallback(() => setIsUnfolded((wasUnfolded) => !wasUnfolded), [])
  const actions = useMemo<JourneyLineRowActions>(
    () => ({ openStep, openStepMenu: onStepMenuPress, openRelatedSteps, toggleFold }),
    [openStep, onStepMenuPress, openRelatedSteps, toggleFold]
  )
  const renderRow = useCallback(
    ({ item }: ListRenderItemInfo<JourneyLineRow>) => (
      <JourneyLineRowView row={item} reader={reader} actions={actions} />
    ),
    [reader, actions]
  )

  const addStep = () => showModal({ journeyId: journey.id })

  const renderNoSteps = () => {
    if (isOwnJourney) {
      return <JourneyOwnNoSteps onAddStepPress={addStep} />
    }

    return <JourneyOtherNoSteps ownerFirstName={ownerFirstName} />
  }

  const renderLineEnd = () => {
    if (!lastStep) {
      return null
    }

    if (!isOwnJourney) {
      return footer ?? null
    }

    return (
      <JourneyOwnLineEnd
        lastStepDate={lastStep.happenedAt}
        categoryQuestion={categoryQuestion}
        onAddStepPress={addStep}
      />
    )
  }

  return (
    <>
      <FlatList
        ref={listRef}
        testID={journeyLineTestIds.list}
        accessibilityLabel={t('journey.line.listLabel')}
        style={styles.list}
        contentContainerStyle={{ paddingBottom: insets.bottom + theme.spacing.lg }}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        ListHeaderComponent={header}
        ListEmptyComponent={renderNoSteps()}
        ListFooterComponent={renderLineEnd()}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={controller.isRefreshing}
            onRefresh={controller.refresh}
            tintColor={theme.colors.secondaryText}
            colors={[theme.colors.primary]}
            progressBackgroundColor={theme.colors.surface}
          />
        }
      />
      <RelatedStepsSheet
        isVisible={relatedSteps.isVisible}
        relatedSteps={relatedSteps.relatedSteps}
        isLoading={relatedSteps.isLoading}
        hasFailed={relatedSteps.hasFailed}
        onRetry={relatedSteps.retry}
        onStepPress={openStep}
        onClose={relatedSteps.close}
      />
    </>
  )
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
})
