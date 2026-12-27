import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { journeyTestIds } from './journeyTestIds'

interface MyJourneysHeaderProps {
  /** Leave out to hide the New Journey button. */
  onNewJourneyPress?: () => void
}

export const MyJourneysHeader: React.FC<MyJourneysHeaderProps> = ({ onNewJourneyPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {t('journey.myJourneys.screenTitle')}
      </Text>
      {onNewJourneyPress && (
        <Button
          testID={journeyTestIds.myJourneys.newJourneyButton}
          title={t('journey.myJourneys.newJourney')}
          iconName="plus"
          variant="outline"
          size="small"
          onPress={onNewJourneyPress}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
      minHeight: 52,
      paddingHorizontal: theme.spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    title: {
      flexShrink: 1,
      fontFamily: fontFamilies.regular,
      fontSize: 20,
      lineHeight: 28,
      color: theme.colors.primaryText,
    },
  })
