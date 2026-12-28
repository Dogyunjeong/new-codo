import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { CardPressable } from '../cards/CardPressable'
import { LineRow } from '../line'
import { getStepShortText, StepWords } from './getStepShortText'
import { QuietStepText } from './QuietStepText'
import { StepGapText } from './StepGapText'
import { getStepLineProps, StepOnLine } from './stepOnLine'
import { DOT_TOP } from './stepRowSizes'

interface PreviousStepRowProps extends StepOnLine, StepWords {
  date: Date
  isPrivate?: boolean
  /** The date of the step below, for the gap between the two */
  nextStepDate?: Date | null
  onPress?: () => void
  /** Space between the top of the row and the step, which the line runs through */
  spaceAbove?: number
  testID?: string
}

/** The step before this one in a single quiet line, and the time until this one. */
export const PreviousStepRow: React.FC<PreviousStepRowProps> = ({
  text,
  hasPhotos,
  date,
  isPrivate = false,
  nextStepDate,
  moment,
  isMilestone,
  enters = 'none',
  leaves,
  onPress,
  spaceAbove = 0,
  testID,
}) => {
  const { t } = useTranslation()
  const shownText = getStepShortText({ text, hasPhotos }, t)

  return (
    <LineRow
      {...getStepLineProps({ moment, isMilestone, enters, leaves })}
      markerTop={spaceAbove + DOT_TOP}
      contentStyle={{ paddingTop: spaceAbove }}
    >
      <CardPressable
        style={onPress && styles.pressArea}
        onPress={onPress}
        accessibilityLabel={[
          t('common.stepLine.previousStepLabel', { text: shownText }),
          isPrivate && t('stepVisibility.onlyYouMarkLabel'),
        ]
          .filter(Boolean)
          .join('. ')}
        accessibilityHint={t('common.cards.openStepHint')}
        testID={testID}
      >
        <QuietStepText text={shownText} maxLines={1} isPrivate={isPrivate} />
      </CardPressable>
      <StepGapText earlierDate={date} laterDate={nextStepDate} />
    </LineRow>
  )
}

const styles = StyleSheet.create({
  pressArea: {
    minHeight: 44,
  },
})
