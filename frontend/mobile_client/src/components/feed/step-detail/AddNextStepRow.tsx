import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardPressable } from '../../cards/CardPressable'
import { getNextStepQuestion } from '../../step-line/getNextStepQuestion'
import { stepDetailTestIds } from './stepDetailTestIds'

interface AddNextStepRowProps {
  lastStepDate: Date
  onPress: () => void
}

/** "What happened next?", under the author's own last step */
export const AddNextStepRow: React.FC<AddNextStepRowProps> = ({ lastStepDate, onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const question = getNextStepQuestion(lastStepDate, t)

  return (
    <CardPressable
      style={styles.row}
      onPress={onPress}
      accessibilityLabel={question}
      accessibilityHint={t('common.stepLine.nextStepPrompt.hint')}
      testID={stepDetailTestIds.nextStepPrompt}
    >
      <Text style={styles.question}>{question}</Text>
      <FontAwesome6 name="plus" size={14} color={theme.colors.primaryText} solid />
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
    },
    question: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.primaryText,
    },
  })
