import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { LineRing, LineRow } from '../line'
import { homeTestIds } from './homeTestIds'

interface Props {
  onStartJourneyPress: () => void
}

/** Where a new person's line begins */
export const OwnJourneyStart: React.FC<Props> = ({ onStartJourneyPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <LineRow
      position="middle"
      enters="open"
      leaves="none"
      marker={<LineRing iconName="plus" />}
      markerTop={20}
      contentStyle={styles.content}
    >
      <Text style={styles.question}>{t('create.openLine.firstStepQuestion')}</Text>
      <Text style={styles.message}>{t('home.ownJourney.noLineYet')}</Text>
      <Button
        title={t('home.ownJourney.startJourney')}
        onPress={onStartJourneyPress}
        testID={homeTestIds.ownJourney.startJourneyButton}
        style={styles.button}
      />
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xl,
    },
    question: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
      marginTop: theme.spacing.xs,
    },
    button: {
      alignSelf: 'flex-start',
      marginTop: theme.spacing.md,
    },
  })
