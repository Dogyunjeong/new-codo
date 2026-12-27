import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardIconButton } from '../../cards/CardIconButton'
import { StepCardHeader } from '../../cards/StepCardHeader'
import { StepContent } from '../../cards/StepContent'
import { StepPhotos } from '../../cards/StepPhotos'
import { StepReactionCounts } from '../../cards/StepReactionCounts'
import { profileViewTestIds } from './profileViewTestIds'
import { StepExtras } from './StepExtras'
import { StepRowProps } from './stepRowActions'

interface SavedStepRowProps extends StepRowProps {
  /** Your own name would lead to the profile you are already on. */
  isAuthorPressable: boolean
}

/** A saved step can be anyone's, so it starts with its author. */
export const SavedStepRow: React.FC<SavedStepRowProps> = ({
  step,
  actions,
  isAuthorPressable,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const openStep = () => actions.onStepPress(step.id)

  return (
    <View style={styles.row} testID={profileViewTestIds.stepRow(step.id)}>
      <View style={styles.header}>
        <StepCardHeader
          step={step}
          onAuthorPress={
            isAuthorPressable ? ({ author }) => actions.onAuthorPress(author.userId) : undefined
          }
          onMorePress={actions.onMorePress}
        />
      </View>

      <StepContent content={step.content} onPress={openStep} />
      <StepPhotos photoUrls={step.photoUrls} onPhotoPress={openStep} />
      <StepExtras
        step={step}
        onJourneyPress={actions.onJourneyPress}
        onInspirationPress={actions.onStepPress}
      />

      <View style={styles.actions}>
        <StepReactionCounts
          step={step}
          onLikePress={actions.onLikePress}
          onCommentPress={openStep}
          likeButtonTestID={testIds.timeline.likeButton(step.id)}
          commentButtonTestID={testIds.timeline.commentButton(step.id)}
        />
        <View style={styles.saveAndShare}>
          <CardIconButton
            iconName="bookmark"
            isIconFilled={step.isSavedByMe}
            onPress={() => actions.onSavePress(step)}
            accessibilityLabel={t('common.cards.save')}
            isSelected={step.isSavedByMe}
            testID={testIds.timeline.saveButton(step.id)}
          />
          <CardIconButton
            iconName="share-nodes"
            onPress={() => actions.onSharePress(step)}
            accessibilityLabel={t('common.cards.share')}
            testID={testIds.timeline.shareButton(step.id)}
          />
        </View>
      </View>
    </View>
  )
}

/** Lines a 16px icon up with the row's edge while its press area stays 44px wide. */
const ICON_BUTTON_SIDE_SPACE = (44 - 16) / 2

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
    },
    // The shared header brings the spacing of a card, which this row does not have.
    header: {
      marginLeft: -theme.spacing.md,
      marginRight: -ICON_BUTTON_SIDE_SPACE,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      // The 44px press areas already leave space above the icons.
      marginTop: -theme.spacing.md,
    },
    saveAndShare: {
      flexDirection: 'row',
      marginRight: -ICON_BUTTON_SIDE_SPACE,
    },
  })
