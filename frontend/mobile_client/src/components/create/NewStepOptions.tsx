import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { getHappenedAtLabel } from './happenedAtLabel'
import { MilestoneSwitch } from './MilestoneSwitch'
import { MomentSelector } from './MomentSelector'
import type { NewStepFormValues, NewStepPicker } from './newStepTypes'
import { StepOptionRow } from './StepOptionRow'

interface NewStepOptionsProps {
  values: NewStepFormValues
  changeValues: (changedValues: Partial<NewStepFormValues>) => void
  isDisabled: boolean
  onOpenPicker: (picker: NewStepPicker) => void
}

/** Everything about a step that can be left out, below its words. */
export const NewStepOptions: React.FC<NewStepOptionsProps> = ({
  values,
  changeValues,
  isDisabled,
  onOpenPicker,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const happenedAtLabel = getHappenedAtLabel({
    happenedAt: values.happenedAt,
    todayLabel: t('stepDate.today'),
    language: i18n.language,
  })

  return (
    <View>
      <Text style={styles.optionalNote}>{t('create.openLine.restIsOptional')}</Text>
      <MomentSelector
        moment={values.moment}
        onChangeMoment={(moment) => changeValues({ moment })}
        isDisabled={isDisabled}
      />
      <StepOptionRow
        testID={createTestIds.happenedAtButton}
        question={t('stepDate.question')}
        answer={happenedAtLabel}
        isDisabled={isDisabled}
        onPress={() => onOpenPicker('date')}
      />
      <MilestoneSwitch
        isMilestone={values.isMilestone}
        onChangeMilestone={(isMilestone) => changeValues({ isMilestone })}
        isDisabled={isDisabled}
      />
      {!values.inspiration && (
        <StepOptionRow
          testID={createTestIds.addInspirationButton}
          question={t('create.inspiration.question')}
          answer={t('create.inspiration.add')}
          isDisabled={isDisabled}
          onPress={() => onOpenPicker('inspiration')}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    optionalNote: {
      ...theme.typography.caption,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.secondaryText,
    },
  })
