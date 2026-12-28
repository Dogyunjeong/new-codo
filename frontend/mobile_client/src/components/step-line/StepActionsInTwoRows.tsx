import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { getLinePosition, LineRow } from '../line'
import type { StepLineActionsProps } from './stepLineActionTypes'
import { StepReplyButtons } from './StepReplyButtons'
import { WITH_YOU_BUTTON_SIDE_SPACE, WithYouButton } from './WithYouButton'

/** The quick replies, and a wide Relate button under them, for a step on its own screen. */
export const StepActionsInTwoRows: React.FC<StepLineActionsProps> = ({
  authorName,
  moment,
  isWithYou,
  onWithYouPress,
  onRelatePress,
  leaves,
  testIDs,
  ...replyButtonsProps
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const position = getLinePosition(moment)
  const exit = leaves ?? position
  const { onCommentPress, onSavePress } = replyButtonsProps
  const hasReplies = Boolean(onWithYouPress || onCommentPress || onSavePress)

  return (
    <>
      {hasReplies && (
        <LineRow
          position={position}
          leaves={onRelatePress ? position : exit}
          contentStyle={styles.replies}
        >
          {onWithYouPress && (
            <WithYouButton
              style={styles.withYouButton}
              authorName={authorName}
              isPressed={isWithYou}
              onPress={onWithYouPress}
              testID={testIDs?.withYou}
            />
          )}
          <View style={styles.icons}>
            <StepReplyButtons {...replyButtonsProps} testIDs={testIDs} />
          </View>
        </LineRow>
      )}
      {onRelatePress && (
        <LineRow position={position} leaves={exit} curve="branches" contentStyle={styles.relate}>
          <Button
            title={t('common.stepLine.relate')}
            // Nothing shouts beside a hard day.
            variant={moment === 'down' ? 'outline' : 'primary'}
            size="large"
            fullWidth
            onPress={onRelatePress}
            accessibilityLabel={t('common.stepLine.relateLabel', { name: authorName })}
            testID={testIDs?.relate}
          />
        </LineRow>
      )}
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    replies: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      paddingBottom: theme.spacing.sm,
    },
    withYouButton: {
      marginLeft: -WITH_YOU_BUTTON_SIDE_SPACE,
    },
    icons: {
      marginLeft: 'auto',
    },
    relate: {
      minHeight: 52,
      justifyContent: 'center',
    },
  })
