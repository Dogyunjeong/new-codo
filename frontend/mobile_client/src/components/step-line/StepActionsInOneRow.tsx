import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { getLinePosition, LineRow } from '../line'
import type { StepLineActionsProps } from './stepLineActionTypes'
import { StepReplyButtons } from './StepReplyButtons'
import { WithYouButton } from './WithYouButton'

/** Relate first, then the quick replies, for a step among others. */
export const StepActionsInOneRow: React.FC<StepLineActionsProps> = ({
  authorName,
  moment,
  isWithYou,
  onWithYouPress,
  withYouCount,
  onRelatePress,
  leaves,
  testIDs,
  ...replyButtonsProps
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const position = getLinePosition(moment)

  return (
    <LineRow
      position={position}
      leaves={leaves ?? position}
      curve={onRelatePress ? 'branches' : undefined}
      contentStyle={styles.actions}
    >
      {onRelatePress && (
        <Button
          title={t('common.stepLine.relate')}
          variant="outline"
          onPress={onRelatePress}
          accessibilityLabel={t('common.stepLine.relateLabel', { name: authorName })}
          testID={testIDs?.relate}
        />
      )}
      <View style={styles.replies}>
        {onWithYouPress && (
          <WithYouButton
            authorName={authorName}
            isPressed={isWithYou}
            count={withYouCount}
            onPress={onWithYouPress}
            testID={testIDs?.withYou}
          />
        )}
        <StepReplyButtons {...replyButtonsProps} testIDs={testIDs} />
      </View>
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    actions: {
      minHeight: 52,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.sm,
    },
    replies: {
      flexDirection: 'row',
      alignItems: 'center',
      marginLeft: 'auto',
    },
  })
