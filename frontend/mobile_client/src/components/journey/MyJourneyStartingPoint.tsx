import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

/** Stands where the last step would be, in a journey without steps. */
export const MyJourneyStartingPoint: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return <Text style={styles.question}>{t('journey.myJourneys.startingPoint')}</Text>
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    question: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
