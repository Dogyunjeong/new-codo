import { COMMUNITY_IDS, type CommunityId } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyPillRadioGroup } from './JourneyPillRadioGroup'

interface JourneyCommunityFieldProps {
  /** Null or missing for no community */
  selectedCommunity: CommunityId | null | undefined
  onSelectCommunity: (community: CommunityId | null) => void
  isLocked: boolean
}

const NO_COMMUNITY = 'none'

export const JourneyCommunityField: React.FC<JourneyCommunityFieldProps> = ({
  selectedCommunity,
  onSelectCommunity,
  isLocked,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  const communityOptions = COMMUNITY_IDS.map((communityId) => ({
    value: communityId,
    name: t(`community.names.${communityId}`),
    testID: journeyTestIds.form.communityOption(communityId),
  }))
  const noCommunityOption = {
    value: NO_COMMUNITY,
    name: t('journey.form.community.none'),
    testID: journeyTestIds.form.communityOption(NO_COMMUNITY),
  } as const

  return (
    <View style={styles.field}>
      <JourneyPillRadioGroup<CommunityId | typeof NO_COMMUNITY>
        label={t('journey.form.community.label')}
        options={[noCommunityOption, ...communityOptions]}
        selectedValue={selectedCommunity ?? NO_COMMUNITY}
        onSelect={(option) => onSelectCommunity(option === NO_COMMUNITY ? null : option)}
        isLocked={isLocked}
      />
      <Text style={styles.hint}>{t('journey.form.community.hint')}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    field: {
      gap: theme.spacing.sm,
    },
    hint: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
