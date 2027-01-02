import type { CommunityId } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { DiscoverSectionTitle } from '../discover/DiscoverSectionTitle'
import { CommunityAppRow } from './CommunityAppRow'
import { getCommunityApps } from './communityValues'

interface CommunitySummaryProps {
  communityId: CommunityId
}

/** What the community is about and its apps, above its steps. The screen header has its name. */
export const CommunitySummary: React.FC<CommunitySummaryProps> = ({ communityId }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const apps = getCommunityApps(communityId)

  return (
    <View>
      <Text style={styles.description}>{t(`community.descriptions.${communityId}`)}</Text>
      {apps.length > 0 && (
        <View style={styles.apps}>
          <DiscoverSectionTitle title={t('community.appsTitle')} hasBandAbove />
          {apps.map((source) => (
            <CommunityAppRow key={source} source={source} />
          ))}
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    description: {
      ...theme.typography.body,
      padding: theme.spacing.lg,
      color: theme.colors.primaryText,
    },
    apps: {
      paddingBottom: theme.spacing.sm,
    },
  })
