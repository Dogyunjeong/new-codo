import type { StepWithNeighbors } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { getCardColors, getCardFrame } from '../../cards/cardColors'
import { getFirstName } from '../../people/personNames'
import { feedTestIds } from '../feedTestIds'
import { AddNextStepRow } from './AddNextStepRow'
import { getStepAfterThis } from './stepAfterThis'
import { StepAroundRow } from './StepAroundRow'

interface StepsAroundCardProps {
  step: StepWithNeighbors
  isOwnStep: boolean
  onAddNextStepPress: () => void
}

/** The step before and the step after in the same journey, or where the journey stands now. */
export const StepsAroundCard: React.FC<StepsAroundCardProps> = ({
  step,
  isOwnStep,
  onAddNextStepPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { openStep } = useStepActions()
  const { previousStep, nextStep, journey } = step
  const stepAfterThis = getStepAfterThis(step, isOwnStep)

  if (!previousStep && stepAfterThis === 'none') {
    return null
  }

  return (
    <View style={styles.card} role="group" aria-label={t('step.stepsAroundLabel')}>
      {previousStep && (
        <StepAroundRow
          place="stepBefore"
          stepAround={previousStep}
          journey={journey}
          onPress={() => openStep(previousStep.stepId)}
          testID={feedTestIds.stepDetail.previousStep}
        />
      )}
      {previousStep && stepAfterThis !== 'none' && <View style={styles.divider} />}
      {nextStep && (
        <StepAroundRow
          place="nextStep"
          stepAround={nextStep}
          journey={journey}
          onPress={() => openStep(nextStep.stepId)}
          testID={feedTestIds.stepDetail.nextStep}
        />
      )}
      {stepAfterThis === 'whatHappenedNext' && (
        <AddNextStepRow lastStepDate={step.happenedAt} onPress={onAddNextStepPress} />
      )}
      {stepAfterThis === 'whereAuthorIsNow' && (
        <Text style={styles.whereAuthorIsNow} testID={feedTestIds.stepDetail.whereAuthorIsNow}>
          {t('step.whereAuthorIsNow', { name: getFirstName(step.author) })}
        </Text>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: getCardFrame(theme),
    divider: {
      height: 1,
      backgroundColor: getCardColors(theme).divider,
    },
    whereAuthorIsNow: {
      ...theme.typography.body,
      padding: theme.spacing.md,
      color: theme.colors.secondaryText,
    },
  })
