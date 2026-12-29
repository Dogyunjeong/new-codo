import type { StepMoment } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { MomentOption } from './MomentOption'
import { StepQuestion } from './StepQuestion'

interface MomentSelectorProps {
  moment: StepMoment
  onChangeMoment: (moment: StepMoment) => void
  isDisabled: boolean
}

/** Optional: a tap on the chosen moment takes the choice back. */
export const MomentSelector: React.FC<MomentSelectorProps> = ({
  moment,
  onChangeMoment,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  const toggleMoment = (pressedMoment: 'up' | 'down') =>
    onChangeMoment(pressedMoment === moment ? null : pressedMoment)

  return (
    <StepQuestion question={t('create.moment.question')}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('create.moment.question')}
        style={styles.options}
      >
        <MomentOption
          testID={createTestIds.momentOption('up')}
          emoji="😊"
          title={t('create.moment.up')}
          hint={t('create.moment.upHint')}
          isSelected={moment === 'up'}
          isDisabled={isDisabled}
          onPress={() => toggleMoment('up')}
        />
        <MomentOption
          testID={createTestIds.momentOption('down')}
          emoji="😔"
          title={t('create.moment.down')}
          hint={t('create.moment.downHint')}
          isSelected={moment === 'down'}
          isDisabled={isDisabled}
          onPress={() => toggleMoment('down')}
        />
      </View>
    </StepQuestion>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    options: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
    },
  })
