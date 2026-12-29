import { STEP_CONTENT_MAX_LENGTH } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, StyleSheet, View } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../../constants/textGrowth'
import { Theme } from '../../../constants/theme'
import { useAuth } from '../../../contexts/AuthContext'
import type { CommentComposerControls } from '../../../hooks/feed/step-detail/useCommentComposer'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Avatar } from '../../common/Avatar'
import { Button } from '../../common/Button'
import { TextField } from '../../common/TextField'
import { feedTestIds } from '../feedTestIds'
import { ReplyBar } from './ReplyBar'

interface CommentComposerProps {
  composer: CommentComposerControls
}

/**
 * On the web Enter sends the comment. On a phone Return starts a new line and the
 * field grows, which a browser's text area doesn't do.
 */
const isSentWithEnterKey = Platform.OS === 'web'

export const CommentComposer: React.FC<CommentComposerProps> = ({ composer }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)
  const { user } = useAuth()
  const { inputRef, text, setText, replyTarget, cancelReply, isTextEmpty, isSending, send } =
    composer

  return (
    <View style={styles.composer}>
      {replyTarget && <ReplyBar username={replyTarget.author.username} onCancel={cancelReply} />}

      <View style={styles.fieldAndSend}>
        <Avatar
          size="medium"
          src={user?.photoURL ?? undefined}
          name={user?.displayName ?? undefined}
          style={styles.avatar}
        />
        <TextField
          ref={inputRef}
          containerStyle={styles.field}
          inputContainerStyle={styles.inputContainer}
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder={t('feed.comments.placeholder')}
          accessibilityLabel={t('feed.comments.placeholder')}
          maxLength={STEP_CONTENT_MAX_LENGTH}
          showCharacterCount={text.length > 0}
          multiline={!isSentWithEnterKey}
          returnKeyType={isSentWithEnterKey ? 'send' : undefined}
          onSubmitEditing={isSentWithEnterKey ? send : undefined}
          blurOnSubmit={false}
          testID={feedTestIds.comments.input}
        />
        <Button
          variant="ghost"
          title={t('feed.comments.send')}
          maxTextGrowth={MAX_TEXT_GROWTH_IN_BARS}
          onPress={send}
          disabled={isTextEmpty}
          loading={isSending}
          style={[styles.sendButton, isTextEmpty && styles.disabledSendButton]}
          testID={feedTestIds.comments.sendButton}
        />
      </View>
    </View>
  )
}

/** The height of the field with one line of text */
const FIELD_HEIGHT = 44
const FIELD_BORDER_WIDTH = 1
const TEXT_LINE_HEIGHT = 22
const AVATAR_SIZE = 32

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    composer: {
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    // Aligned to the top, so the avatar and Send stay put when the counter appears.
    fieldAndSend: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
    },
    avatar: {
      marginTop: (FIELD_HEIGHT - AVATAR_SIZE) / 2,
    },
    field: {
      flex: 1,
    },
    // Half the height makes a pill of one line and keeps the corners even as the field grows.
    inputContainer: {
      minHeight: FIELD_HEIGHT,
      borderWidth: FIELD_BORDER_WIDTH,
      borderRadius: FIELD_HEIGHT / 2,
    },
    input: {
      fontSize: 16,
      lineHeight: TEXT_LINE_HEIGHT,
      minHeight: FIELD_HEIGHT - 2 * FIELD_BORDER_WIDTH,
      maxHeight: 120,
      paddingVertical: (FIELD_HEIGHT - 2 * FIELD_BORDER_WIDTH - TEXT_LINE_HEIGHT) / 2,
    },
    sendButton: {
      minHeight: FIELD_HEIGHT,
      paddingHorizontal: theme.spacing.sm,
    },
    disabledSendButton: {
      backgroundColor: 'transparent',
    },
  })
