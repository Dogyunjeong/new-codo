import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { LineRing, LineRow } from '../line'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneysEmptyStateProps {
  onNewJourneyPress: () => void
}

/** A line that is still open, with the ring where the first journey starts. */
export const MyJourneysEmptyState: React.FC<MyJourneysEmptyStateProps> = ({
  onNewJourneyPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View testID={myJourneysTestIds.empty}>
      <LineRow position="middle" leaves="open" style={styles.lineAbove} />
      <LineRow
        position="middle"
        enters="open"
        leaves="open"
        marker={<LineRing iconName="plus" />}
        markerTop={20}
        contentStyle={styles.content}
      >
        <Text accessibilityRole="header" style={styles.title}>
          {t('journey.myJourneys.empty.title')}
        </Text>
        <Text style={styles.message}>{t('journey.myJourneys.empty.message')}</Text>
        <Button
          testID={`${myJourneysTestIds.empty}-action-button`}
          title={t('journey.myJourneys.empty.action')}
          onPress={onNewJourneyPress}
        />
      </LineRow>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    lineAbove: {
      height: 28,
    },
    content: {
      alignItems: 'flex-start',
      paddingBottom: theme.spacing.xl,
    },
    title: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      marginTop: theme.spacing.xs,
      marginBottom: theme.spacing.lg,
      color: theme.colors.secondaryText,
    },
  })
