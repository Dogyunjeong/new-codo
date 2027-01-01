import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneysHeaderProps {
  /** Leave out to hide the New Journey button. */
  onNewJourneyPress?: () => void
}

export const MyJourneysHeader: React.FC<MyJourneysHeaderProps> = ({ onNewJourneyPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)

  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('journey.myJourneys.screenTitle')}
      </Text>
      {onNewJourneyPress && (
        <Button
          testID={myJourneysTestIds.newJourneyButton}
          title={t('journey.myJourneys.newJourney')}
          iconName="plus"
          variant="outline"
          size="small"
          maxTextGrowth={MAX_TEXT_GROWTH_IN_BARS}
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
      ...theme.typography.tabScreenTitle,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
  })
