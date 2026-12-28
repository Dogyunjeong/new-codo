import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../../../hooks/useTheme'
import { IconButton } from '../../../common/IconButton'
import { StepEntryRow } from '../../../step-line'
import { getStepPerson } from '../../getStepPerson'
import { getStepAnswers } from './getStepAnswers'
import type { JourneyLineReader } from './journeyLineReader'
import type { StepLineRow } from './journeyLineRowTypes'
import { journeyLineTestIds } from './journeyLineTestIds'

const MENU_BUTTON_WIDTH = 44
const MENU_BUTTON_RIGHT = 3

interface JourneyStepRowProps {
  row: StepLineRow
  reader: JourneyLineReader
  onPress: () => void
  onMenuPress: () => void
}

/** One step on the journey's line, with the button that opens its menu */
export const JourneyStepRow: React.FC<JourneyStepRowProps> = ({
  row,
  reader,
  onPress,
  onMenuPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const { step } = row
  const isFaceOfAuthorShown = row.isLastStep && !reader.isOwnJourney
  // The entry itself ends `spacing.lg` before the screen's edge, so only the rest is covered
  const menuButtonSpace = MENU_BUTTON_WIDTH + MENU_BUTTON_RIGHT - theme.spacing.lg

  return (
    <View>
      <StepEntryRow
        text={step.content}
        linkUrl={step.linkUrl}
        photoUrls={step.photoUrls}
        date={step.happenedAt}
        sharedAt={step.createdAt}
        isYearShown={row.isYearShown}
        nextStepDate={row.nextStepDate}
        moment={step.moment}
        isMilestone={step.isMilestone}
        isPrivate={step.isPrivate}
        author={isFaceOfAuthorShown ? getStepPerson(step.author) : undefined}
        {...getStepAnswers(step, reader)}
        firstLineTrailingSpace={menuButtonSpace}
        enters={row.enters}
        leaves={row.leaves}
        isDrawnIn={row.isDrawnIn}
        isDrawnToNext={row.isDrawnToNext}
        onPress={onPress}
        testID={journeyLineTestIds.step(step.id)}
      />
      <IconButton
        iconName="ellipsis"
        accessibilityLabel={t('common.cards.moreOptions')}
        onPress={onMenuPress}
        style={styles.menuButton}
        testID={journeyLineTestIds.stepMenuButton(step.id)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // Next to the entry instead of inside it: the entry is a button, and a button can't hold another
  menuButton: {
    position: 'absolute',
    top: -4,
    right: MENU_BUTTON_RIGHT,
  },
})
