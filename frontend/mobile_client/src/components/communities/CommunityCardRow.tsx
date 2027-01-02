import { COMMUNITY_IDS } from '@base/shared-types'
import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { DiscoverSectionTitle } from '../discover/DiscoverSectionTitle'
import { CommunityCard } from './CommunityCard'

/** Every community, side by side in Discover. */
export const CommunityCardRow: React.FC = () => {
  const { t } = useTranslation()
  const router = useRouter()
  const styles = useThemedStyles(createStyles)

  return (
    <View>
      <DiscoverSectionTitle title={t('community.sectionTitle')} hasBandAbove={false} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}
      >
        {COMMUNITY_IDS.map((communityId) => (
          <CommunityCard
            key={communityId}
            communityId={communityId}
            onPress={() =>
              router.push({ pathname: '/community/[communityId]', params: { communityId } })
            }
          />
        ))}
      </ScrollView>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cards: {
      gap: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.lg,
    },
  })
