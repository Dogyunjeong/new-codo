import type { CommunityId } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { partnerAppTestIds } from './communityTestIds'
import { LetterBadge } from './LetterBadge'

interface PartnerAppIntroProps {
  name: string
  communityId: CommunityId
}

/** The app's badge and name, and the way to the community it belongs to */
export const PartnerAppIntro: React.FC<PartnerAppIntroProps> = ({ name, communityId }) => {
  const { t } = useTranslation()
  const router = useRouter()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const communityName = t(`community.names.${communityId}`)
  const communityLabel = t('partnerApp.communityLabel')

  // `navigate` and not `push`: a double tap must not open the same screen twice.
  const openCommunity = () =>
    router.navigate({ pathname: '/community/[communityId]', params: { communityId } })

  return (
    <View style={styles.intro}>
      <LetterBadge name={name} />
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={styles.name}>
          {name}
        </Text>
        <CardPressable
          testID={partnerAppTestIds.communityLink}
          onPress={openCommunity}
          accessibilityLabel={`${communityLabel}, ${communityName}`}
          accessibilityHint={t('community.openHint')}
          style={styles.communityLink}
        >
          <Text style={styles.community}>
            {communityLabel} • <Text style={styles.communityName}>{communityName}</Text>
          </Text>
          <FontAwesome6
            aria-hidden
            name="chevron-right"
            size={10}
            color={theme.colors.secondaryText}
            solid
          />
        </CardPressable>
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    intro: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xs,
    },
    texts: {
      flex: 1,
      alignItems: 'flex-start',
    },
    name: {
      ...theme.typography.journeyName,
      color: theme.colors.primaryText,
    },
    communityLink: {
      minHeight: 44,
      maxWidth: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    community: {
      ...theme.typography.body,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
    communityName: {
      color: theme.colors.primaryText,
    },
  })
