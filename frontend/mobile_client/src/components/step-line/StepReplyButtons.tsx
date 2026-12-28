import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { CardIconButton } from '../cards/CardIconButton'
import type { StepLineActionsProps } from './stepLineActionTypes'

type StepReplyButtonsProps = Pick<
  StepLineActionsProps,
  'commentsCount' | 'onCommentPress' | 'isSaved' | 'onSavePress' | 'testIDs'
>

/** The comment and save icons at the right end of a step's actions. */
export const StepReplyButtons: React.FC<StepReplyButtonsProps> = ({
  commentsCount,
  onCommentPress,
  isSaved = false,
  onSavePress,
  testIDs,
}) => {
  const { t } = useTranslation()
  const commentLabel =
    commentsCount === undefined
      ? t('common.stepLine.comments')
      : t('common.cards.comment', {
          commentsCount: t('common.cards.commentsCount', { count: commentsCount }),
        })

  if (!onCommentPress && !onSavePress) {
    return null
  }

  return (
    <View style={styles.buttons}>
      {onCommentPress && (
        <CardIconButton
          iconName="comment"
          isIconFilled={false}
          isProminent
          onPress={onCommentPress}
          accessibilityLabel={commentLabel}
          testID={testIDs?.comment}
        />
      )}
      {onSavePress && (
        <CardIconButton
          iconName="bookmark"
          isIconFilled={isSaved}
          isProminent
          onPress={onSavePress}
          accessibilityLabel={t('common.stepLine.save')}
          isSelected={isSaved}
          testID={testIDs?.save}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  buttons: {
    flexDirection: 'row',
    // Pulls the 18px icon in its 44px press area to the right edge.
    marginRight: -13,
  },
})
