import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { BottomSheet } from '../common/BottomSheet'
import { Button } from '../common/Button'
import { getNeighbourStepsText } from './getNeighbourStepsText'
import { StepDateCalendar } from './StepDateCalendar'
import { stepDateTestIds } from './stepDateTestIds'

interface StepDateSheetProps {
  isVisible: boolean
  date: Date
  /** The journey's last step before `date` */
  earlierStepDate?: Date
  /** The journey's first step after `date` */
  laterStepDate?: Date
  /** Called with every day that is chosen, while the sheet stays open */
  onChangeDate: (date: Date) => void
  onClose: () => void
}

export const StepDateSheet: React.FC<StepDateSheetProps> = ({
  isVisible,
  date,
  earlierStepDate,
  laterStepDate,
  onChangeDate,
  onClose,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const neighbourStepsText = getNeighbourStepsText(
    { earlierStepDate, laterStepDate },
    new Date(),
    t,
    i18n.language
  )

  return (
    <BottomSheet
      testID={stepDateTestIds.sheet}
      isVisible={isVisible}
      title={t('stepDate.question')}
      onClose={onClose}
    >
      {neighbourStepsText && (
        <Text
          testID={stepDateTestIds.neighbourSteps}
          aria-live="polite"
          style={styles.neighbourSteps}
        >
          {neighbourStepsText}
        </Text>
      )}
      <StepDateCalendar date={date} onChangeDate={onChangeDate} />
      <View style={styles.done}>
        <Button
          testID={stepDateTestIds.doneButton}
          title={t('stepDate.done')}
          onPress={onClose}
          size="large"
          fullWidth
        />
      </View>
    </BottomSheet>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    neighbourSteps: {
      ...theme.typography.body,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      color: theme.colors.secondaryText,
    },
    done: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
    },
  })
