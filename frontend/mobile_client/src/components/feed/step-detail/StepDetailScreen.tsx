import { useNavigation, useRouter } from 'expo-router'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { useHoldModalTurn, useModalTurn } from '../../../hooks/feed/step-detail/useModalTurn'
import { useStepDetail } from '../../../hooks/feed/step-detail/useStepDetail'
import { useStepNavigation } from '../../../hooks/feed/useStepNavigation'
import { useGoBackOr } from '../../../hooks/useGoBackOr'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { EmptyState } from '../../common/EmptyState'
import { ErrorState } from '../../common/ErrorState'
import { IconButton } from '../../common/IconButton'
import { KeyboardArea } from '../../common/KeyboardArea'
import { ScreenFrame } from '../../common/ScreenFrame'
import { ScreenHeader } from '../../common/ScreenHeader'
import { feedTestIds } from '../feedTestIds'
import { StepMenu } from '../StepMenu'
import { StepDetailContent } from './StepDetailContent'
import { StepDetailSkeleton } from './StepDetailSkeleton'

interface StepDetailScreenProps {
  stepId: string
}

export const StepDetailScreen: React.FC<StepDetailScreenProps> = ({ stepId }) => {
  const { t } = useTranslation()
  const { openJourney } = useStepNavigation()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const navigation = useNavigation()
  const leaveStepDetail = useGoBackOr('/')
  const stepDetail = useStepDetail(stepId)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { isModalVisible: isAddStepModalOpen } = useAddStepModal()
  const modalTurn = useModalTurn()
  const { stepState } = stepDetail
  const step = stepState.status === 'ready' ? stepState.step : null
  const journey = step?.journey

  useHoldModalTurn(modalTurn, (isMenuOpen && step !== null) || isAddStepModalOpen)

  const handleStepGone = () => {
    // The browser's own back button may have left this screen in the meantime.
    if (navigation.isFocused()) {
      leaveStepDetail()
    }
  }

  // A notice fills the height it is given; inside a plain View it stays near the top.
  const renderStepState = () => {
    switch (stepState.status) {
      case 'loading':
        return <StepDetailSkeleton />
      case 'error':
        return (
          <View>
            <ErrorState
              title={t('feed.stepDetail.error.title')}
              onRetry={stepDetail.retry}
              testID={feedTestIds.stepDetail.error}
            />
          </View>
        )
      case 'notFound':
        return (
          <View>
            <EmptyState
              iconName="mountain"
              title={t('feed.stepDetail.notFound.title')}
              message={t('feed.stepDetail.notFound.message')}
              actionLabel={t('feed.stepDetail.notFound.action')}
              onActionPress={() => router.dismissTo('/')}
              testID={feedTestIds.stepDetail.notFound}
            />
          </View>
        )
      case 'ready':
        return (
          <StepDetailContent
            step={stepState.step}
            stepDetail={stepDetail}
            modalTurn={modalTurn}
          />
        )
    }
  }

  return (
    <ScreenFrame>
      {/* Android draws edge to edge, so there too the keyboard covers the screen without padding. */}
      <KeyboardArea style={styles.keyboardArea}>
        <ScreenHeader
          title={journey?.title ?? t('feed.stepDetail.title')}
          titleLink={
            journey
              ? {
                  onPress: () => openJourney(journey.journeyId),
                  accessibilityHint: t('common.cards.openJourneyHint'),
                }
              : undefined
          }
          onBackPress={leaveStepDetail}
          rightContent={
            step && (
              <IconButton
                iconName="ellipsis-vertical"
                accessibilityLabel={t('feed.stepDetail.options')}
                onPress={() => modalTurn.openInTurn(() => setIsMenuOpen(true))}
                style={styles.moreButton}
                testID={feedTestIds.stepDetail.moreButton}
              />
            )
          }
          testID={feedTestIds.stepDetail.header}
        />
        {renderStepState()}
      </KeyboardArea>

      <StepMenu
        step={isMenuOpen ? step : null}
        onClose={() => setIsMenuOpen(false)}
        onDeleted={handleStepGone}
        onAuthorBlocked={handleStepGone}
      />
    </ScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    keyboardArea: {
      flex: 1,
    },
    // As far from the edge as the back button
    moreButton: {
      marginRight: -theme.spacing.md,
    },
  })
