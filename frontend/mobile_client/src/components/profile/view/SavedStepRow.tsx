import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { ICON_BUTTON_SIDE_SPACE } from '../../cards/CardIconButton'
import { StepActionsRow } from '../../cards/StepActionsRow'
import { StepCardHeader } from '../../cards/StepCardHeader'
import { StepContent } from '../../cards/StepContent'
import { StepPhotos } from '../../cards/StepPhotos'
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

      <StepActionsRow
        step={step}
        onLikePress={actions.onLikePress}
        onCommentPress={openStep}
        onSavePress={actions.onSavePress}
        onSharePress={actions.onSharePress}
      />
    </View>
  )
}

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
  })
