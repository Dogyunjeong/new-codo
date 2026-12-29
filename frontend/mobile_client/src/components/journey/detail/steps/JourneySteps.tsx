import type { JourneyLineStep } from '@base/shared-types'
import React, { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, type ListRenderItemInfo, RefreshControl, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Theme } from '../../../../constants/theme'
import { useAddStepModal } from '../../../../contexts/AddStepModalContext'
import { useAuth } from '../../../../contexts/AuthContext'
import { useStepActions } from '../../../../hooks/feed/useStepActions'
import type { JourneyDetail } from '../../../../hooks/journey/detail/loadJourneyDetail'
import { useJourneyCategoryQuestion } from '../../../../hooks/journey/detail/useJourneyCategoryQuestion'
import type { JourneyDetailController } from '../../../../hooks/journey/detail/useJourneyDetail'
import { useJustAddedStep } from '../../../../hooks/journey/detail/useJustAddedStep'
import { useTheme } from '../../../../hooks/useTheme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../../../cards/cardColors'
import { renderPullToRefreshScroll } from '../../../common/renderPullToRefreshScroll'
import { getFirstName } from '../../../feed/personNames'
import { RelatedStepsSheet } from '../../../related-steps'
import { buildJourneyStepRows } from './buildJourneyStepRows'
import { JourneyCategoryQuestion } from './JourneyCategoryQuestion'
import { JourneyOtherNoSteps } from './JourneyOtherNoSteps'
import { JourneyOwnNoSteps } from './JourneyOwnNoSteps'
import type { JourneyStepRow } from './journeyStepRowTypes'
import { type JourneyStepRowActions, JourneyStepRowView } from './JourneyStepRowView'
import { journeyStepsTestIds } from './journeyStepsTestIds'
import { useRelatedSteps } from './useRelatedSteps'
import { useScrollToJustAddedStep } from './useScrollToJustAddedStep'

interface JourneyStepsProps {
  controller: JourneyDetailController
  detail: JourneyDetail
  isOwnJourney: boolean
  header: React.ReactElement
  /** Stands below the last step of someone else's journey */
  footer?: React.ReactElement
  onStepMenuPress: (step: JourneyLineStep) => void
}

/** A journey as post cards, from its first step down to its latest */
export const JourneySteps: React.FC<JourneyStepsProps> = ({
  controller,
  detail,
  isOwnJourney,
  header,
  footer,
  onStepMenuPress,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const { user } = useAuth()
  const { showModal } = useAddStepModal()
  const stepActions = useStepActions()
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

  const rows = useMemo(
    () => buildJourneyStepRows(steps, { isUnfolded, justAddedStepId }),
    [steps, isUnfolded, justAddedStepId]
  )
  const { listRef, handleScrollToIndexFailed } = useScrollToJustAddedStep(rows, justAddedStepId)

  const ownerOrAuthor = owner ?? lastStep?.author
  const ownerFirstName = ownerOrAuthor ? getFirstName(ownerOrAuthor) : ''
  const viewerId = user?.userId

  const toggleFold = useCallback(() => setIsUnfolded((wasUnfolded) => !wasUnfolded), [])
  const actions = useMemo<JourneyStepRowActions>(
    () => ({ stepActions, openStepMenu: onStepMenuPress, openRelatedSteps, toggleFold }),
    [stepActions, onStepMenuPress, openRelatedSteps, toggleFold]
  )
  const renderRow = useCallback(
    ({ item }: ListRenderItemInfo<JourneyStepRow>) => (
      <JourneyStepRowView
        row={item}
        isOwnJourney={isOwnJourney}
        viewerId={viewerId}
        actions={actions}
      />
    ),
    [isOwnJourney, viewerId, actions]
  )

  const addStep = () => showModal({ journeyId: journey.id })

  const renderNoSteps = () => {
    if (isOwnJourney) {
      return <JourneyOwnNoSteps onAddStepPress={addStep} />
    }

    return <JourneyOtherNoSteps ownerFirstName={ownerFirstName} />
  }

  const renderBelowSteps = () => {
    if (!lastStep) {
      return null
    }

    if (!isOwnJourney) {
      return footer ?? null
    }

    if (!categoryQuestion.isAsked) {
      return null
    }

    return (
      <JourneyCategoryQuestion
        isSaving={categoryQuestion.isSaving}
        onCategoryPress={(category) => void categoryQuestion.chooseCategory(category)}
        onNotNowPress={categoryQuestion.dismiss}
      />
    )
  }

  return (
    <>
      <FlatList
        ref={listRef}
        testID={journeyStepsTestIds.list}
        accessibilityLabel={t('journey.steps.listLabel')}
        style={styles.list}
        contentContainerStyle={[styles.cards, { paddingBottom: insets.bottom + theme.spacing.xxl }]}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        ItemSeparatorComponent={CardGap}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={styles.aboveSteps}
        ListFooterComponentStyle={styles.belowSteps}
        ListEmptyComponent={renderNoSteps()}
        ListFooterComponent={renderBelowSteps()}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        showsVerticalScrollIndicator={false}
        renderScrollComponent={renderPullToRefreshScroll}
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
        onStepPress={stepActions.openStep}
        onClose={relatedSteps.close}
      />
    </>
  )
}

const CardGap: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return <View style={styles.gap} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      backgroundColor: getCardListBackgroundColor(theme),
    },
    cards: {
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
    },
    aboveSteps: {
      paddingBottom: theme.spacing.xxl,
    },
    belowSteps: {
      paddingTop: theme.spacing.xxl,
    },
    gap: {
      height: theme.spacing.xxl,
    },
  })
