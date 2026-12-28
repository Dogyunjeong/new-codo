import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyOtherNoStepsProps {
  ownerFirstName: string
}

/** Someone else's journey without a step the reader can see */
export const JourneyOtherNoSteps: React.FC<JourneyOtherNoStepsProps> = ({ ownerFirstName }) => {
  const styles = useThemedStyles(createStyles)
  const { t } = useTranslation()
  const message = ownerFirstName
    ? t('journey.detail.noSteps.otherMessage', { name: ownerFirstName })
    : t('journey.detail.noSteps.otherMessageWithoutName')

  return (
    <View style={styles.container} testID={journeyLineTestIds.noSteps}>
      <Text style={styles.title}>{t('journey.detail.noSteps.title')}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      padding: theme.spacing.lg,
      paddingTop: 28,
    },
    title: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      marginTop: theme.spacing.xs,
      color: theme.colors.secondaryText,
    },
  })
