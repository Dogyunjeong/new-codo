import type { StepExcerpt, StepJourney } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardPressable } from '../../cards/CardPressable'
import { getStepShortText } from '../../cards/getStepShortText'
import { isStepSeenOnlyByAuthor } from '../../cards/isStepSeenOnlyByAuthor'
import { formatDayThisYear } from '../../cards/stepTimes'
import { ShortenedText } from '../../common/ShortenedText'
import { PrivateStepMark } from '../../step-visibility/PrivateStepMark'

interface StepAroundRowProps {
  place: 'stepBefore' | 'nextStep'
  stepAround: StepExcerpt
  journey: StepJourney | null
  onPress: () => void
  testID: string
}

/** "Step before • April 16", with the start of that step under it */
export const StepAroundRow: React.FC<StepAroundRowProps> = ({
  place,
  stepAround,
  journey,
  onPress,
  testID,
}) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const { excerpt, hasPhotos, happenedAt, isPrivate } = stepAround
  const text = getStepShortText({ text: excerpt, hasPhotos }, t)
  const placeAndDay = t(`step.${place}`, { day: formatDayThisYear(happenedAt, i18n.language) })
  const isOnlyForAuthor = isStepSeenOnlyByAuthor({ isPrivate, journey })
  const labelParts = [placeAndDay, isOnlyForAuthor && t('stepVisibility.onlyYouMarkLabel'), text]

  return (
    <CardPressable
      style={styles.row}
      onPress={onPress}
      accessibilityLabel={labelParts.filter(Boolean).join('. ')}
      accessibilityHint={t('common.cards.openStepHint')}
      testID={testID}
    >
      <View style={styles.texts}>
        <View style={styles.placeLine}>
          <Text style={styles.place}>{placeAndDay}</Text>
          {isOnlyForAuthor && <PrivateStepMark />}
        </View>
        <ShortenedText style={styles.text} maxLines={1}>
          {text}
        </ShortenedText>
      </View>
      <FontAwesome6 name="chevron-right" size={12} color={theme.colors.secondaryText} solid />
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 60,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
    },
    texts: {
      flex: 1,
      gap: 2,
    },
    placeLine: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.sm,
    },
    place: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
