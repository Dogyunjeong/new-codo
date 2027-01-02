import type { PostSource } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { communityTestIds } from './communityTestIds'
import { LetterBadge } from './LetterBadge'

interface CommunityAppRowProps {
  source: PostSource
}

/** A partner app of the community; opens the app's page. */
export const CommunityAppRow: React.FC<CommunityAppRowProps> = ({ source }) => {
  const { t } = useTranslation()
  const router = useRouter()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const name = t(`partnerApp.names.${source}`)

  return (
    <CardPressable
      testID={communityTestIds.appRow(source)}
      onPress={() => router.push({ pathname: '/partner-app/[source]', params: { source } })}
      accessibilityLabel={name}
      accessibilityHint={t('partnerApp.openHint')}
      style={styles.row}
    >
      <LetterBadge name={name} />
      <Text style={styles.name}>{name}</Text>
      <View aria-hidden>
        <FontAwesome6 name="chevron-right" size={14} color={theme.colors.secondaryText} solid />
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    name: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.primaryText,
    },
  })
