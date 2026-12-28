import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { Avatar } from '../common/Avatar'
import { LineRow } from '../line'
import { LINE_GUTTER_WIDTH } from '../line/linePositions'
import { getPersonFullName } from './peopleNames'
import { getStepMetaParts } from './stepMeta'
import { StepMetaLine } from './StepMetaLine'
import { getStepLineProps, StepOnLine } from './stepOnLine'
import type { StepPerson } from './stepPerson'
import { formatStepTime } from './stepTimes'

interface StepAuthorRowProps extends StepOnLine {
  author: StepPerson
  /** When it happened */
  date: Date
  /** When it was shared, which is later for a back-dated step */
  sharedAt: Date
  isFirstStep?: boolean
  isPrivate?: boolean
  onAuthorPress?: () => void
  /** Space between the top of the row and the author, which the line runs through */
  spaceAbove?: number
  /** The step itself: its text, photos and so on, with a gap of `md` between them */
  children?: ReactNode
}

/** The author on the line, "4h ago • Up Moment • Milestone • Only you", and the step under it. */
export const StepAuthorRow: React.FC<StepAuthorRowProps> = ({
  author,
  date,
  sharedAt,
  moment,
  isMilestone,
  isFirstStep,
  isPrivate = false,
  enters,
  leaves,
  onAuthorPress,
  spaceAbove = 0,
  children,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const name = getPersonFullName(author, t)
  const metaParts = [
    formatStepTime({ date, sharedAt }, t, i18n.language),
    ...getStepMetaParts({ moment, isMilestone, isFirstStep }, t),
  ]
  const privacyLabel = isPrivate ? t('stepVisibility.onlyYouMarkLabel') : null

  return (
    <LineRow
      {...getStepLineProps({ moment, isMilestone, enters, leaves })}
      marker={<Avatar size="medium" src={author.avatarUrl} name={author.name} />}
      markerTop={spaceAbove + AUTHOR_HEIGHT / 2}
      contentStyle={{ paddingTop: spaceAbove }}
    >
      <CardPressable
        style={styles.author}
        onPress={onAuthorPress}
        accessibilityLabel={[name, ...metaParts, privacyLabel].filter(Boolean).join(', ')}
        accessibilityHint={t('common.cards.openAuthorHint')}
      >
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <StepMetaLine parts={metaParts} isPrivate={isPrivate} />
      </CardPressable>
      {children !== undefined && <View style={styles.step}>{children}</View>}
    </LineRow>
  )
}

const AUTHOR_HEIGHT = 44

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    author: {
      minHeight: AUTHOR_HEIGHT,
      // Reaches over the line, so that the face there can be pressed too.
      marginLeft: -LINE_GUTTER_WIDTH,
      paddingLeft: LINE_GUTTER_WIDTH,
      justifyContent: 'center',
    },
    name: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
    step: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
    },
  })
