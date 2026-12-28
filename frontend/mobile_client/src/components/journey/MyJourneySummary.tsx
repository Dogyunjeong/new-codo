import type { OwnJourney } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PrivateStepMark } from '../step-visibility'
import type { MyJourneyTexts } from './getMyJourneyTexts'
import { JourneyActivityBadge } from './JourneyActivityBadge'

interface MyJourneySummaryProps {
  journey: OwnJourney
  texts: MyJourneyTexts
}

/** The name and the last step. The label of the section has the same words, so screen readers skip these. */
export const MyJourneySummary: React.FC<MyJourneySummaryProps> = ({ journey, texts }) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View aria-hidden style={styles.summary}>
      <View style={styles.nameRow}>
        <Text numberOfLines={2} style={styles.name}>
          {journey.title}
        </Text>
        {journey.isPrivate && (
          <FontAwesome6 name="lock" size={12} color={theme.colors.secondaryText} solid />
        )}
        <JourneyActivityBadge activity={journey.activity} stepsCount={journey.stepsCount} />
      </View>
      <View style={styles.captionRow}>
        <Text style={styles.caption}>{texts.lastStepCaption}</Text>
        {journey.lastStep?.isPrivate && <PrivateStepMark isIconOnly />}
      </View>
      <Text numberOfLines={2} style={styles.words}>
        {texts.words}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Touches go through to the press area of the section.
    summary: {
      pointerEvents: 'none',
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    name: {
      ...theme.typography.sectionTitle,
      fontFamily: fontFamilies.medium,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
    captionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    caption: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    words: {
      ...theme.typography.body,
      marginTop: 2,
      color: theme.colors.primaryText,
    },
  })
