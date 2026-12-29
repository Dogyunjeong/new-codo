import type { StepDetails } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getFirstName } from '../feed/personNames'
import { formatCount } from '../profile/view/formatCount'
import { CardPressable } from './CardPressable'

interface StepReactionCountsProps {
  step: StepDetails
  onLikePress?: (step: StepDetails) => void
  onCommentPress?: (step: StepDetails) => void
  likeButtonTestID: string
  commentButtonTestID: string
  isWithYouTextShown?: boolean
}

/** "I'm With You" and comments, with their counts. Without a callback they are only text. */
export const StepReactionCounts: React.FC<StepReactionCountsProps> = ({
  step,
  onLikePress,
  onCommentPress,
  likeButtonTestID,
  commentButtonTestID,
  isWithYouTextShown = false,
}) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const { user } = useAuth()
  const styles = useThemedStyles(createStyles)
  const name = getFirstName(step.author)
  const isOwnStep = step.author.userId === user?.userId
  const likesCount = isOwnStep
    ? t('common.stepLine.withYou.onYourStep.withoutNames', { count: step.likesCount })
    : t('common.cards.likesCount', { count: step.likesCount, name })
  const likeLabelParts = [t('common.cards.like', { name }), step.likesCount > 0 && likesCount]
  const commentsCount = t('common.cards.commentsCount', { count: step.commentsCount })

  return (
    <View style={styles.counts}>
      <CardPressable
        style={styles.count}
        onPress={onLikePress && (() => onLikePress(step))}
        accessibilityLabel={onLikePress ? likeLabelParts.filter(Boolean).join('. ') : likesCount}
        isSelected={step.isLikedByMe}
        testID={likeButtonTestID}
      >
        <FontAwesome6 name="heart" size={16} color={theme.colors.primaryText} solid={step.isLikedByMe} />
        {isWithYouTextShown && (
          <Text style={styles.countText}>{t('common.stepLine.withYou.button')}</Text>
        )}
        <Text style={styles.countText}>{formatCount(step.likesCount, t, i18n.language)}</Text>
      </CardPressable>

      <CardPressable
        style={styles.count}
        onPress={onCommentPress && (() => onCommentPress(step))}
        accessibilityLabel={onCommentPress ? t('common.cards.comment', { commentsCount }) : commentsCount}
        testID={commentButtonTestID}
      >
        <FontAwesome6 name="comment" size={16} color={theme.colors.primaryText} />
        <Text style={styles.countText}>{formatCount(step.commentsCount, t, i18n.language)}</Text>
      </CardPressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    counts: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    count: {
      minWidth: 48,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    countText: {
      ...theme.typography.caption,
      color: theme.colors.primaryText,
    },
  })
