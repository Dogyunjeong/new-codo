import type { CommentDetails } from '@base/shared-types'
import React, { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { formatRelativeTime } from '../../cards/cardDates'
import { CardPressable } from '../../cards/CardPressable'
import { Avatar } from '../../common/Avatar'
import { Button } from '../../common/Button'
import { feedTestIds } from '../feedTestIds'

interface CommentRowProps {
  ref: Ref<View>
  comment: CommentDetails
  /** Shown indented under the comment it answers */
  isNested?: boolean
  isReplyTarget?: boolean
  onAuthorPress: (userId: string) => void
  onReplyPress?: (comment: CommentDetails) => void
  onDeletePress: (comment: CommentDetails) => void
}

export const CommentRow: React.FC<CommentRowProps> = ({
  ref,
  comment,
  isNested = false,
  isReplyTarget = false,
  onAuthorPress,
  onReplyPress,
  onDeletePress,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author } = comment
  const hasButtons = Boolean(onReplyPress) || comment.isMine

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.row, isNested && styles.nestedRow, isReplyTarget && styles.replyTargetRow]}
      testID={feedTestIds.comments.row(comment.id)}
    >
      <CardPressable
        style={[styles.avatarPressArea, isNested && styles.nestedAvatarPressArea]}
        onPress={() => onAuthorPress(author.userId)}
        accessibilityLabel={author.displayName}
        accessibilityHint={t('common.cards.openAuthorHint')}
      >
        <Avatar
          size={isNested ? 'small' : 'medium'}
          src={author.avatarUrl}
          name={author.displayName}
        />
      </CardPressable>

      <View style={styles.texts}>
        <Text style={styles.name}>
          {author.displayName}
          <Text style={styles.time}>
            {` • ${formatRelativeTime(comment.createdAt, t, i18n.language)}`}
          </Text>
        </Text>
        <Text style={styles.content}>{comment.content}</Text>

        {hasButtons && (
          <View style={styles.buttons}>
            {onReplyPress && (
              <Button
                variant="ghost"
                size="small"
                title={t('feed.comments.reply')}
                accessibilityLabel={t('feed.comments.replyTo', { name: author.displayName })}
                onPress={() => onReplyPress(comment)}
                style={styles.button}
                textStyle={styles.buttonText}
                testID={feedTestIds.comments.replyButton(comment.id)}
              />
            )}
            {comment.isMine && (
              <Button
                variant="ghost"
                size="small"
                title={t('feed.comments.delete')}
                accessibilityLabel={t('feed.comments.deleteYourComment')}
                onPress={() => onDeletePress(comment)}
                style={styles.button}
                textStyle={[styles.buttonText, styles.deleteButtonText]}
                testID={feedTestIds.comments.deleteButton(comment.id)}
              />
            )}
          </View>
        )}
      </View>
    </View>
  )
}

/** Makes the 32px and 24px avatars 44px press areas without moving them. */
const AVATAR_SIDE_SPACE = (44 - 32) / 2
const NESTED_AVATAR_SIDE_SPACE = (44 - 24) / 2

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
    },
    nestedRow: {
      paddingLeft: 60,
      paddingBottom: theme.spacing.md,
    },
    replyTargetRow: {
      backgroundColor: theme.colors.surface,
    },
    avatarPressArea: {
      width: 44,
      height: 44,
      margin: -AVATAR_SIDE_SPACE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nestedAvatarPressArea: {
      margin: -NESTED_AVATAR_SIDE_SPACE,
    },
    texts: {
      flex: 1,
    },
    name: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
    time: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    content: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    buttons: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      // Lines the first label up with the text above it.
      marginLeft: -theme.spacing.sm,
    },
    button: {
      minWidth: 44,
      minHeight: 44,
      paddingHorizontal: theme.spacing.sm,
      // The shared button's border would push the label 1px to the right.
      borderWidth: 0,
    },
    buttonText: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    deleteButtonText: {
      color: theme.colors.danger,
    },
  })
