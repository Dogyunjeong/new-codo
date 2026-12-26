import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Avatar } from '../common/Avatar'
import { getCardColors } from './cardColors'
import { formatRelativeTime } from './cardDates'
import { CardIconButton } from './CardIconButton'
import { CardPressable } from './CardPressable'
import { StepCardData } from './cardTypes'

interface StepCardHeaderProps {
  step: StepCardData
  onAuthorPress?: (step: StepCardData) => void
  onMorePress?: (step: StepCardData) => void
}

export const StepCardHeader: React.FC<StepCardHeaderProps> = ({ step, onAuthorPress, onMorePress }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author, journey } = step
  const postedAt = formatRelativeTime(step.createdAt, t, i18n.language)
  const categoryAndTime = journey ? [t(`common.categories.${journey.category}`), postedAt] : [postedAt]

  return (
    <View style={styles.header}>
      <CardPressable
        style={styles.author}
        onPress={onAuthorPress && (() => onAuthorPress(step))}
        accessibilityLabel={[author.displayName, ...categoryAndTime].join(', ')}
        accessibilityHint={t('common.cards.openAuthorHint')}
      >
        <Avatar size="medium" src={author.avatarUrl} name={author.displayName} />
        <View style={styles.authorTexts}>
          <Text style={styles.authorName} numberOfLines={1}>
            {author.displayName}
          </Text>
          <Text style={styles.categoryAndTime} numberOfLines={1}>
            {categoryAndTime.join(' • ')}
          </Text>
        </View>
      </CardPressable>

      {onMorePress && (
        <CardIconButton
          iconName="ellipsis-vertical"
          onPress={() => onMorePress(step)}
          accessibilityLabel={t('common.cards.moreOptions')}
          testID={testIds.feed.moreButton(step.id)}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      minHeight: 61,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: getCardColors(theme).divider,
    },
    author: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    authorTexts: {
      flex: 1,
    },
    authorName: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    categoryAndTime: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
