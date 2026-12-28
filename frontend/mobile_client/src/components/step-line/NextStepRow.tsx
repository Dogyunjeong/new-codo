import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { LinePosition, LineRow } from '../line'
import { getStepShortText, StepWords } from './getStepShortText'
import { QuietStepText } from './QuietStepText'
import { StepGapText } from './StepGapText'
import { getStepLineProps, StepOnLine } from './stepOnLine'
import { DOT_TOP } from './stepRowSizes'

interface NextStepRowProps extends Omit<StepOnLine, 'enters'>, StepWords {
  date: Date
  isPrivate?: boolean
  /** The step above, which the line comes from */
  previousStepPosition: LinePosition
  previousStepDate: Date
  onPress?: () => void
  testID?: string
}

/** The time since the step above, and the step that came next in two quiet lines. */
export const NextStepRow: React.FC<NextStepRowProps> = ({
  text,
  hasPhotos,
  date,
  isPrivate = false,
  previousStepPosition,
  previousStepDate,
  moment,
  isMilestone,
  leaves,
  onPress,
  testID,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const stepLineProps = getStepLineProps({ moment, isMilestone, leaves })
  const shownText = getStepShortText({ text, hasPhotos }, t)

  return (
    <>
      <LineRow
        position={previousStepPosition}
        leaves={stepLineProps.position}
        contentStyle={styles.gap}
      >
        <StepGapText earlierDate={previousStepDate} laterDate={date} />
      </LineRow>
      <LineRow {...stepLineProps} markerTop={DOT_TOP}>
        <CardPressable
          style={styles.step}
          onPress={onPress}
          accessibilityLabel={[
            t('common.stepLine.nextStepLabel', { text: shownText }),
            isPrivate && t('stepVisibility.onlyYouMarkLabel'),
          ]
            .filter(Boolean)
            .join('. ')}
          accessibilityHint={t('common.cards.openStepHint')}
          testID={testID}
        >
          <QuietStepText text={shownText} maxLines={2} isPrivate={isPrivate} />
        </CardPressable>
      </LineRow>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    gap: {
      minHeight: 40,
      paddingTop: theme.spacing.sm,
    },
    step: {
      minHeight: 44,
      paddingBottom: theme.spacing.md,
    },
  })
