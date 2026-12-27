import type { StepMoment } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { MomentOption } from './MomentOption'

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
    <View style={styles.section}>
      <Text style={styles.question}>{t('create.moment.question')}</Text>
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
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
    },
    question: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    options: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
  })
