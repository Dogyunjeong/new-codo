import { STEP_CONTENT_MAX_LENGTH } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, StyleSheet, View } from 'react-native'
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
  const styles = useThemedStyles(createStyles)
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
          onPress={send}
          disabled={isTextEmpty}
          loading={isSending}
          style={styles.sendButton}
          testID={feedTestIds.comments.sendButton}
        />
      </View>
    </View>
  )
}

/** The height of a TextField with one line */
const FIELD_HEIGHT = 48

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
      paddingVertical: theme.spacing.md,
    },
    avatar: {
      marginTop: (FIELD_HEIGHT - 32) / 2,
    },
    field: {
      flex: 1,
    },
    input: {
      minHeight: FIELD_HEIGHT - 2,
      maxHeight: 120,
    },
    sendButton: {
      minHeight: FIELD_HEIGHT,
      paddingHorizontal: theme.spacing.sm,
    },
  })
