import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { Button } from '../../../common/Button'
import { LineRing, LineRow } from '../../../line'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyOwnNoStepsProps {
  onAddStepPress: () => void
}

/** The start of the reader's own journey, before its first step */
export const JourneyOwnNoSteps: React.FC<JourneyOwnNoStepsProps> = ({ onAddStepPress }) => {
  const styles = useThemedStyles(createStyles)
  const { t } = useTranslation()

  return (
    <View testID={journeyLineTestIds.noSteps}>
      <LineRow position="middle" leaves="open" style={styles.lineAbove} />
      <LineRow
        position="middle"
        enters="open"
        leaves="none"
        marker={<LineRing iconName="plus" />}
        markerTop={20}
        contentStyle={styles.content}
      >
        <Text style={styles.title}>{t('journey.line.firstStep.question')}</Text>
        <Text style={styles.message}>{t('journey.line.firstStep.message')}</Text>
        <Button
          title={t('journey.line.firstStep.addButton')}
          size="medium"
          onPress={onAddStepPress}
          style={styles.addButton}
          testID={journeyLineTestIds.addFirstStepButton}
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
      paddingTop: 8,
      paddingBottom: 40,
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
    addButton: {
      alignSelf: 'flex-start',
      marginTop: theme.spacing.lg,
    },
  })
