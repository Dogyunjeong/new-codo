import type { StepDetails } from '@base/shared-types'
import type { TFunction } from 'i18next'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { formatRelativeTime } from '../../cards/cardDates'
import { CardPressable } from '../../cards/CardPressable'
import { Avatar } from '../../common/Avatar'

interface StepDetailAuthorProps {
  step: StepDetails
  onPress: () => void
}

const getMomentLabel = (moment: StepDetails['moment'], t: TFunction): string | null => {
  switch (moment) {
    case 'up':
      return t('feed.stepDetail.upMoment')
    case 'down':
      return t('feed.stepDetail.downMoment')
    default:
      return null
  }
}

/** The author, and "Healing • 4h ago • Up Moment" */
export const StepDetailAuthor: React.FC<StepDetailAuthorProps> = ({ step, onPress }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author, journey } = step
  const details = [
    journey && t(`common.categories.${journey.category}`),
    formatRelativeTime(step.createdAt, t, i18n.language),
    getMomentLabel(step.moment, t),
  ].filter(Boolean)

  return (
    <CardPressable
      style={styles.author}
      onPress={onPress}
      accessibilityLabel={[author.displayName, ...details].join(', ')}
      accessibilityHint={t('common.cards.openAuthorHint')}
    >
      <Avatar size="medium" src={author.avatarUrl} name={author.displayName} />
      <View style={styles.texts}>
        <Text style={styles.name}>{author.displayName}</Text>
        <Text style={styles.details}>{details.join(' • ')}</Text>
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    author: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    texts: {
      flex: 1,
    },
    name: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    details: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
