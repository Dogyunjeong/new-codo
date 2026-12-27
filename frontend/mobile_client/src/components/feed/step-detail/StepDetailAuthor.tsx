import type { StepDetails } from '@base/shared-types'
import type { TFunction } from 'i18next'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardPressable } from '../../cards/CardPressable'
import { getCategoryAndTime } from '../../cards/getCategoryAndTime'
import { AvatarWithName } from '../../people/AvatarWithName'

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
  const { author } = step
  const details = [
    ...getCategoryAndTime(step, t, i18n.language),
    getMomentLabel(step.moment, t),
  ].filter(Boolean)

  return (
    <CardPressable
      style={styles.author}
      onPress={onPress}
      accessibilityLabel={[author.displayName, ...details].join(', ')}
      accessibilityHint={t('common.cards.openAuthorHint')}
    >
      <AvatarWithName
        name={author.displayName}
        detail={details.join(' • ')}
        avatarUrl={author.avatarUrl}
        avatarSize="medium"
        isFullTextShown
      />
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
  })
