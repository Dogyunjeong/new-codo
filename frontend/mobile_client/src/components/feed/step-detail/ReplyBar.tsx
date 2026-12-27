import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { IconButton } from '../../common/IconButton'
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
      <Text style={styles.text} numberOfLines={1}>
        {t('feed.comments.replyingTo', { username })}
      </Text>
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
