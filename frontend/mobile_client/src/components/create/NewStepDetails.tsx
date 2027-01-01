import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getHappenedAtLabel } from './happenedAtLabel'
import { HappenedAtRow } from './HappenedAtRow'
import { MilestoneSwitch } from './MilestoneSwitch'
import type { NewStepFormValues } from './newStepTypes'

interface NewStepDetailsProps {
  values: Pick<NewStepFormValues, 'happenedAt' | 'isMilestone'>
  changeValues: (changedValues: Partial<NewStepFormValues>) => void
  isDisabled: boolean
  onChooseDay: () => void
}

/** The day the step happened, and whether it is a milestone. */
export const NewStepDetails: React.FC<NewStepDetailsProps> = ({
  values,
  changeValues,
  isDisabled,
  onChooseDay,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const happenedAtLabel = getHappenedAtLabel({
    happenedAt: values.happenedAt,
    todayLabel: t('stepDate.today'),
    language: i18n.language,
  })

  return (
    <View style={styles.details}>
      <HappenedAtRow
        happenedAtLabel={happenedAtLabel}
        isDisabled={isDisabled}
        onPress={onChooseDay}
      />
      <MilestoneSwitch
        isMilestone={values.isMilestone}
        onChangeMilestone={(isMilestone) => changeValues({ isMilestone })}
        isDisabled={isDisabled}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    details: {
      gap: theme.spacing.md,
    },
  })
