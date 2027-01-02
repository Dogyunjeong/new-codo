import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTextBesideOthersStyle } from '../../hooks/useTextBesideOthersStyle'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AvatarWithName } from '../people/AvatarWithName'
import { getCardColors } from './cardColors'
import { CardIconButton } from './CardIconButton'
import { CardPressable } from './CardPressable'
import { getCategoryAndTime, type StepTimeShown } from './getCategoryAndTime'
import { getStepSourceLabels } from './getStepSourceLabels'
import { StepSourceLink } from './StepSourceLink'
import { StepSourceMark } from './StepSourceMark'

interface StepCardHeaderProps {
  step: StepDetails
  timeShown?: StepTimeShown
  onAuthorPress?: (step: StepDetails) => void
  /** Takes "from Woojoolearn" out of the author's press area and makes it a link of its own. */
  onSourcePress?: (step: StepDetails) => void
  onMorePress?: (step: StepDetails) => void
  moreButtonTestID: string
}

/** The picture, the category and a long date fit in it. With less room beside the link, the link takes its own line. */
const AUTHOR_MIN_WIDTH = 212

export const StepCardHeader: React.FC<StepCardHeaderProps> = ({
  step,
  timeShown,
  onAuthorPress,
  onSourcePress,
  onMorePress,
  moreButtonTestID,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const authorBesideLink = useTextBesideOthersStyle(AUTHOR_MIN_WIDTH)
  const { author, source } = step
  const isSourceLink = Boolean(source && onSourcePress)
  const sourceInAuthor = isSourceLink ? undefined : source
  const categoryAndTime = getCategoryAndTime(step, t, i18n.language, timeShown)

  return (
    <View style={[styles.header, isSourceLink && styles.headerWithLink]}>
      <CardPressable
        style={[styles.author, isSourceLink ? authorBesideLink : styles.authorFillingRow]}
        onPress={onAuthorPress && (() => onAuthorPress(step))}
        accessibilityLabel={[
          author.displayName,
          ...categoryAndTime,
          ...getStepSourceLabels(sourceInAuthor, t),
        ].join(', ')}
        accessibilityHint={t('common.cards.openAuthorHint')}
      >
        <AvatarWithName
          name={author.displayName}
          detail={categoryAndTime.join(' • ')}
          detailMark={<StepSourceMark source={sourceInAuthor} />}
          avatarUrl={author.avatarUrl}
          avatarSize="medium"
        />
      </CardPressable>

      {source && onSourcePress && (
        <StepSourceLink source={source} onPress={() => onSourcePress(step)} />
      )}

      {onMorePress && (
        <CardIconButton
          iconName="ellipsis-vertical"
          onPress={() => onMorePress(step)}
          accessibilityLabel={t('common.cards.moreOptionsForStep', { name: author.displayName })}
          testID={moreButtonTestID}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      minHeight: 61,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: theme.spacing.sm,
      paddingLeft: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: getCardColors(theme).divider,
    },
    headerWithLink: {
      flexWrap: 'wrap',
      columnGap: theme.spacing.sm,
      paddingRight: theme.spacing.md,
    },
    authorFillingRow: {
      flex: 1,
    },
    author: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  })
