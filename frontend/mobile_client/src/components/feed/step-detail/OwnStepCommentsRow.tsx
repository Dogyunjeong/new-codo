import type { StepOnLine } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { feedTestIds } from '../feedTestIds'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardPressable } from '../../cards/CardPressable'
import { getLinePosition, LineRow } from '../../line'
import type { LineExit } from '../../line'

interface OwnStepCommentsRowProps {
  step: StepOnLine
  leaves: LineExit
  onPress: () => void
}

/** People can't be with themselves, save or relate to their own step, so only comments are left. */
export const OwnStepCommentsRow: React.FC<OwnStepCommentsRowProps> = ({
  step,
  leaves,
  onPress,
}) => {
  const styles = useThemedStyles(createStyles)
  const theme = useTheme()
  const { t } = useTranslation()
  const commentsText = t('common.cards.commentsCount', { count: step.commentsCount })

  return (
    <LineRow position={getLinePosition(step.moment)} leaves={leaves}>
      <CardPressable
        onPress={onPress}
        accessibilityLabel={commentsText}
        accessibilityHint={t('step.showCommentsHint')}
        testID={feedTestIds.stepDetail.commentButton}
        style={styles.commentsButton}
      >
        <FontAwesome6 name="comment" size={18} color={theme.colors.primaryText} />
        <Text style={styles.commentsText}>{commentsText}</Text>
      </CardPressable>
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    commentsButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.sm,
      minHeight: 44,
    },
    commentsText: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
