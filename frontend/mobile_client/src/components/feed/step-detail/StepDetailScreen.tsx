import { useNavigation, useRouter } from 'expo-router'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { useLeaveStepDetail } from '../../../hooks/feed/step-detail/useLeaveStepDetail'
import { useStepDetail } from '../../../hooks/feed/step-detail/useStepDetail'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { EmptyState } from '../../common/EmptyState'
import { ErrorState } from '../../common/ErrorState'
import { IconButton } from '../../common/IconButton'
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
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const navigation = useNavigation()
  const leaveStepDetail = useLeaveStepDetail()
  const stepDetail = useStepDetail(stepId)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { stepState } = stepDetail
  const step = stepState.status === 'ready' ? stepState.step : null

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
        return <StepDetailContent step={stepState.step} stepDetail={stepDetail} />
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* Android draws edge to edge, so there too the keyboard covers the screen without padding. */}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboardArea}>
        <ScreenHeader
          title={t('feed.stepDetail.title')}
          onBackPress={leaveStepDetail}
          rightContent={
            step && (
              <IconButton
                iconName="ellipsis-vertical"
                accessibilityLabel={t('feed.stepDetail.options')}
                onPress={() => setIsMenuOpen(true)}
                style={styles.moreButton}
                testID={feedTestIds.stepDetail.moreButton}
              />
            )
          }
          testID={feedTestIds.stepDetail.header}
        />
        {renderStepState()}
      </KeyboardAvoidingView>

      <StepMenu
        step={isMenuOpen ? step : null}
        onClose={() => setIsMenuOpen(false)}
        onDeleted={handleStepGone}
        onAuthorBlocked={handleStepGone}
      />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    keyboardArea: {
      flex: 1,
    },
    // As far from the edge as the back button
    moreButton: {
      marginRight: -theme.spacing.md,
    },
  })
