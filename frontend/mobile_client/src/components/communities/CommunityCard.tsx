import type { CommunityId } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { ShortenedText } from '../common/ShortenedText'
import { createExploreJourneyCardStyle } from '../discover/exploreJourneyCardStyles'
import { communityTestIds } from './communityTestIds'

interface CommunityCardProps {
  communityId: CommunityId
  onPress: () => void
}

export const CommunityCard: React.FC<CommunityCardProps> = ({ communityId, onPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const name = t(`community.names.${communityId}`)
  const description = t(`community.descriptions.${communityId}`)

  return (
    <CardPressable
      testID={communityTestIds.communityCard(communityId)}
      onPress={onPress}
      accessibilityLabel={`${name}, ${description}`}
      accessibilityHint={t('community.openHint')}
      style={styles.card}
    >
      <ShortenedText style={styles.name} maxLines={2}>
        {name}
      </ShortenedText>
      <ShortenedText style={styles.description} maxLines={3}>
        {description}
      </ShortenedText>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      ...createExploreJourneyCardStyle(theme),
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
    },
    name: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    description: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
