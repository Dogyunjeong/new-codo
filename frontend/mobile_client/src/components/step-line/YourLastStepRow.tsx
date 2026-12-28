import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { LineRow } from '../line'
import { getStepShortText, StepWords } from './getStepShortText'
import { StepMetaLine } from './StepMetaLine'
import { getStepLineProps, StepOnLine } from './stepOnLine'
import { DOT_TOP } from './stepRowSizes'
import { getStepBeforeText, getYourLastStepText } from './stepTimes'

interface YourLastStepRowProps extends StepOnLine, StepWords {
  date: Date
  isPrivate?: boolean
  /** Above a new step with an earlier day, where this may not be the last step: "The step before, June 1, 2025" */
  isBeforeBackDatedStep?: boolean
  onPress?: () => void
  testID?: string
}

/** "Your last step, 2 days ago" and how it began: where the reader picks up their own line. */
export const YourLastStepRow: React.FC<YourLastStepRowProps> = ({
  text,
  hasPhotos,
  date,
  isPrivate = false,
  isBeforeBackDatedStep = false,
  moment,
  isMilestone,
  enters = 'none',
  leaves,
  onPress,
  testID,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const title = isBeforeBackDatedStep
    ? getStepBeforeText(date, t, i18n.language)
    : getYourLastStepText(date, t, i18n.language)
  const privacyLabel = isPrivate ? t('stepVisibility.onlyYouMarkLabel') : null
  const shownText = getStepShortText({ text, hasPhotos }, t)

  return (
    <LineRow {...getStepLineProps({ moment, isMilestone, enters, leaves })} markerTop={DOT_TOP}>
      <CardPressable
        style={styles.step}
        onPress={onPress}
        accessibilityLabel={[title, privacyLabel, shownText].filter(Boolean).join('. ')}
        accessibilityHint={t('common.cards.openStepHint')}
        testID={testID}
      >
        <StepMetaLine parts={[title]} isPrivate={isPrivate} />
        <Text style={styles.text} numberOfLines={2}>
          {shownText}
        </Text>
      </CardPressable>
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    step: {
      minHeight: 44,
      paddingBottom: theme.spacing.md,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
