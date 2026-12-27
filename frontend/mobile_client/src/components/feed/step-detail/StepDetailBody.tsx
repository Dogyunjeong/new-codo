import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { StepContent } from '../../cards/StepContent'
import { StepHashtags } from '../../cards/StepHashtags'
import { StepInspiredBy } from '../../cards/StepInspiredBy'
import { StepJourneyLine } from '../../cards/StepJourneyLine'
import { StepKindBadges } from '../../cards/StepKindBadges'
import { StepLink } from '../../cards/StepLink'
import { StepPhotos } from '../../cards/StepPhotos'
import { StepDetailActions } from './StepDetailActions'
import { StepDetailAuthor } from './StepDetailAuthor'

interface StepDetailBodyProps {
  step: StepDetails
  onCommentPress: () => void
}

export const StepDetailBody: React.FC<StepDetailBodyProps> = ({ step, onCommentPress }) => {
  const styles = useThemedStyles(createStyles)
  const { openAuthor, openJourney, openLink, openStep } = useStepActions()
  const { journey, inspiredBy, linkUrl } = step

  return (
    <View>
      <View style={styles.step}>
        <StepDetailAuthor step={step} onPress={() => openAuthor(step.author.userId)} />
        {/* The moment is named in the author's line, so only a milestone needs a badge. */}
        {step.isMilestone && <StepKindBadges stepKinds={['breakthrough']} />}
        <StepContent content={step.content} />
        <StepPhotos photoUrls={step.photoUrls} />
        {!!linkUrl && <StepLink linkUrl={linkUrl} onPress={() => openLink(linkUrl)} />}
        <StepHashtags hashtags={step.hashtags} />
        {journey && (
          <StepJourneyLine journey={journey} onPress={() => openJourney(journey.journeyId)} />
        )}
      </View>

      <StepDetailActions step={step} onCommentPress={onCommentPress} />

      {inspiredBy && (
        <View style={styles.inspiredBy}>
          <StepInspiredBy inspiredBy={inspiredBy} onPress={() => openStep(inspiredBy.stepId)} />
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The gap must be `md`: the text and the journey line reach that far into it.
    step: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.lg,
    },
    inspiredBy: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.xl,
    },
  })
