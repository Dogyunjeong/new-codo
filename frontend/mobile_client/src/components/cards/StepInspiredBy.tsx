import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Avatar } from '../common/Avatar'
import { getCardColors } from './cardColors'
import { CardPressable } from './CardPressable'

interface StepInspiredByProps {
  inspiredBy: NonNullable<StepDetails['inspiredBy']>
  onPress?: () => void
}

/** The quoted step that inspired this one. */
export const StepInspiredBy: React.FC<StepInspiredByProps> = ({ inspiredBy, onPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const inspiredByAuthor = t('common.cards.inspiredBy', { username: inspiredBy.authorUsername })

  return (
    <CardPressable
      style={styles.quote}
      onPress={onPress}
      accessibilityLabel={[inspiredByAuthor, inspiredBy.excerpt].filter(Boolean).join('. ')}
      accessibilityHint={t('common.cards.openStepHint')}
    >
      <View style={styles.author}>
        <Avatar size="small" src={inspiredBy.authorAvatarUrl} name={inspiredBy.authorUsername} />
        <Text style={styles.authorText} numberOfLines={1}>
          {inspiredByAuthor}
        </Text>
      </View>

      {/* A step can be photos only, and then there is nothing to quote. */}
      {inspiredBy.excerpt !== '' && (
        <Text style={styles.excerpt} numberOfLines={3}>
          {t('common.cards.quote', { text: inspiredBy.excerpt })}
        </Text>
      )}
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    quote: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
      borderLeftWidth: 4,
      borderLeftColor: getCardColors(theme).insetBar,
      borderRadius: theme.borderRadius.sm,
      backgroundColor: getCardColors(theme).inset,
    },
    author: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    authorText: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
    excerpt: {
      ...theme.typography.caption,
      color: theme.colors.primaryText,
    },
  })
