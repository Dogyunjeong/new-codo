import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { LineExit, LinePosition, LineRing, LineRow } from '../line'
import { LINE_GUTTER_WIDTH } from '../line/linePositions'
import { getNextStepQuestion } from './getNextStepQuestion'

interface NextStepPromptProps {
  lastStepDate?: Date | null
  /** Where the line comes from. The next step has no moment yet, so it is the middle by default. */
  position?: LinePosition
  /** `none` where the dots would run into empty space below the ring */
  leaves?: LineExit
  /** Space between the top of the row and the ring, which the dotted line runs through */
  spaceAbove?: number
  onPress: () => void
  testID?: string
}

/** The open end of the reader's own line: "What happened next?" */
export const NextStepPrompt: React.FC<NextStepPromptProps> = ({
  lastStepDate,
  position = 'middle',
  leaves = 'open',
  spaceAbove = 0,
  onPress,
  testID,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const question = getNextStepQuestion(lastStepDate, t)

  return (
    <LineRow
      position={position}
      enters="open"
      leaves={leaves}
      marker={<LineRing iconName="plus" />}
      markerTop={spaceAbove + PROMPT_HEIGHT / 2}
      contentStyle={{ paddingTop: spaceAbove }}
    >
      <CardPressable
        style={styles.prompt}
        onPress={onPress}
        accessibilityLabel={question}
        accessibilityHint={t('common.stepLine.nextStepPrompt.hint')}
        testID={testID}
      >
        <Text style={styles.question}>{question}</Text>
      </CardPressable>
    </LineRow>
  )
}

const PROMPT_HEIGHT = 48

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    prompt: {
      minHeight: PROMPT_HEIGHT,
      // Reaches over the line, so that the ring there can be pressed too.
      marginLeft: -LINE_GUTTER_WIDTH,
      paddingLeft: LINE_GUTTER_WIDTH,
      justifyContent: 'center',
    },
    question: {
      ...theme.typography.body,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
  })
