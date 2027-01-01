import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { IconButton } from '../../common/IconButton'
import { ShortenedText } from '../../common/ShortenedText'
import { feedTestIds } from '../feedTestIds'

interface ReplyBarProps {
  username: string
  onCancel: () => void
}

export const ReplyBar: React.FC<ReplyBarProps> = ({ username, onCancel }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.bar} testID={feedTestIds.comments.replyBar}>
      <ShortenedText style={styles.text} maxLines={1}>
        {t('feed.comments.replyingTo', { username })}
      </ShortenedText>
      <IconButton
        iconName="xmark"
        accessibilityLabel={t('feed.comments.cancelReply')}
        onPress={onCancel}
        testID={feedTestIds.comments.cancelReplyButton}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: theme.spacing.lg,
      backgroundColor: theme.colors.surface,
    },
    text: {
      ...theme.typography.caption,
      flex: 1,
      color: theme.colors.primaryText,
    },
  })
