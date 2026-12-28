import type { StepMoment } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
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
  const downMomentAnswer = moment === 'down' ? t('create.openLine.downMomentChosen') : null

  useIosAnnouncement(downMomentAnswer)

  const toggleMoment = (pressedMoment: 'up' | 'down') =>
    onChangeMoment(pressedMoment === moment ? null : pressedMoment)

  return (
    <View>
      <Text style={styles.question}>{t('create.moment.question')}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('create.moment.question')}
        style={styles.options}
      >
        <MomentOption
          testID={createTestIds.momentOption('down')}
          moment="down"
          title={t('create.moment.down')}
          isSelected={moment === 'down'}
          isDisabled={isDisabled}
          onPress={() => toggleMoment('down')}
        />
        <MomentOption
          testID={createTestIds.momentOption('up')}
          moment="up"
          title={t('create.moment.up')}
          isSelected={moment === 'up'}
          isDisabled={isDisabled}
          onPress={() => toggleMoment('up')}
        />
      </View>
      {/* Always there, because browsers only announce what changes inside a status. */}
      <View role="status" aria-live="polite">
        {downMomentAnswer && (
          <Text testID={createTestIds.downMomentAnswer} style={styles.answer}>
            {downMomentAnswer}
          </Text>
        )}
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    question: {
      ...theme.typography.body,
      paddingTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.primaryText,
    },
    options: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
    },
    answer: {
      ...theme.typography.caption,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      color: theme.colors.secondaryText,
    },
  })
