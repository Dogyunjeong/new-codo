import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { StepContent } from '../cards/StepContent'
import { StepLink } from '../cards/StepLink'
import { StepPhotos } from '../cards/StepPhotos'
import { Avatar } from '../common/Avatar'
import { LineRow, LineRowProps } from '../line'
import { getStepAnswersText } from './getStepAnswersText'
import { getStepShortText } from './getStepShortText'
import { StepGapText } from './StepGapText'
import { getStepMetaParts } from './stepMeta'
import { StepMetaLine } from './StepMetaLine'
import { getStepLineProps, StepOnLine } from './stepOnLine'
import type { StepPerson } from './stepPerson'
import { DOT_TOP } from './stepRowSizes'
import { getEntryTime } from './stepTimes'

interface StepEntryRowProps extends StepOnLine, Pick<LineRowProps, 'isDrawnIn' | 'isDrawnToNext'> {
  /** Empty for a step with only photos or a link */
  text: string
  linkUrl?: string
  photoUrls?: string[]
  /** When it happened */
  date: Date
  /** When it was shared, which is later for a back-dated step */
  sharedAt: Date
  /** For the first entry, and wherever the year changes */
  isYearShown?: boolean
  /** The date of the entry below, for the gap between the two */
  nextStepDate?: Date | null
  isPrivate?: boolean
  /** The author's face instead of a dot, for where someone else is now */
  author?: StepPerson
  /** Who answered. In someone else's journey the reader at most, because their names are not loaded there. */
  withYouPeople?: StepPerson[]
  /** Shown to every reader */
  withYouCount?: number
  /** In someone else's journey: "87 people are with Emma" instead of "with you" */
  otherAuthorName?: string
  commentsCount?: number
  /** Kept free at the end of the first line, for a button that stands over it */
  firstLineTrailingSpace?: number
  onPress?: () => void
  testID?: string
}

/** A step in its journey: "May 14 • Down Moment", its words and photos, and who answered. */
export const StepEntryRow: React.FC<StepEntryRowProps> = ({
  text,
  linkUrl,
  photoUrls = [],
  date,
  sharedAt,
  isYearShown = false,
  nextStepDate,
  moment,
  isMilestone,
  isPrivate = false,
  author,
  withYouPeople = [],
  withYouCount,
  otherAuthorName,
  commentsCount,
  firstLineTrailingSpace,
  enters,
  leaves,
  isDrawnIn,
  isDrawnToNext,
  onPress,
  testID,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const lineProps = getStepLineProps({ moment, isMilestone, enters, leaves })
  const marker = author ? (
    <Avatar size="medium" src={author.avatarUrl} name={author.name} />
  ) : (
    lineProps.marker
  )
  const { day, recentTime } = getEntryTime({ date, sharedAt }, isYearShown, t, i18n.language)
  const metaParts = [recentTime, ...getStepMetaParts({ moment, isMilestone }, t)].filter(
    (part) => part !== null,
  )
  const answers = getStepAnswersText(
    { people: withYouPeople, totalCount: withYouCount, commentsCount, otherAuthorName },
    t,
  )
  const labelParts = [
    [day, ...metaParts].join(', '),
    isPrivate && t('stepVisibility.onlyYouMarkLabel'),
    getStepShortText({ text, hasPhotos: photoUrls.length > 0 }, t),
    answers,
  ]

  return (
    <LineRow
      {...lineProps}
      marker={marker}
      markerTop={DOT_TOP}
      isDrawnIn={isDrawnIn}
      isDrawnToNext={isDrawnToNext}
    >
      <CardPressable
        style={styles.entry}
        onPress={onPress}
        accessibilityLabel={labelParts.filter(Boolean).join('. ')}
        accessibilityHint={t('common.cards.openStepHint')}
        testID={testID}
      >
        <StepMetaLine
          title={day}
          parts={metaParts}
          isPrivate={isPrivate}
          trailingSpace={firstLineTrailingSpace}
        />
        <View style={styles.step}>
          <StepContent content={text} textSize="large" />
          <StepPhotos photoUrls={photoUrls} />
          {linkUrl && <StepLink linkUrl={linkUrl} />}
          {answers && <Text style={styles.answers}>{answers}</Text>}
        </View>
      </CardPressable>
      <StepGapText earlierDate={date} laterDate={nextStepDate} />
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    entry: {
      minHeight: 44,
    },
    step: {
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.md,
    },
    answers: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
