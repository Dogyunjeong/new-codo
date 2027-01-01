import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { getCategoryAndTime } from '../cards/getCategoryAndTime'
import { getStepSourceLabels } from '../cards/getStepSourceLabels'
import { StepSourceMark } from '../cards/StepSourceMark'
import { ShortenedText } from '../common/ShortenedText'
import { AvatarWithName } from '../people/AvatarWithName'
import { createStepRowStyle } from './discoverRowStyles'

interface StepRowProps {
  step: StepDetails
  onPress: () => void
  testID: string
}

/** A step in short: who shared it, when, and the start of its text. */
export const StepRow: React.FC<StepRowProps> = ({ step, onPress, testID }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author, source } = step
  const categoryAndTime = getCategoryAndTime(step, t, i18n.language)
  const text = step.content.trim() || t('discover.photoStep')

  return (
    <CardPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={[
        author.displayName,
        ...categoryAndTime,
        ...getStepSourceLabels(source, t),
        text,
      ].join(', ')}
      accessibilityHint={t('common.cards.openStepHint')}
      style={styles.row}
    >
      <View style={styles.author}>
        <AvatarWithName
          name={author.displayName}
          detail={categoryAndTime.join(' • ')}
          detailMark={<StepSourceMark source={source} />}
          avatarUrl={author.avatarUrl}
        />
      </View>
      <ShortenedText style={styles.text} maxLines={2}>
        {text}
      </ShortenedText>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: createStepRowStyle(theme),
    author: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
