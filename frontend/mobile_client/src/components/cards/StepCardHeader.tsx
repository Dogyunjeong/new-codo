import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AvatarWithName } from '../people/AvatarWithName'
import { getCardColors } from './cardColors'
import { CardIconButton } from './CardIconButton'
import { CardPressable } from './CardPressable'
import { getCategoryAndTime, type StepTimeShown } from './getCategoryAndTime'
import { getStepSourceLabels } from './getStepSourceLabels'
import { StepSourceMark } from './StepSourceMark'

interface StepCardHeaderProps {
  step: StepDetails
  timeShown?: StepTimeShown
  onAuthorPress?: (step: StepDetails) => void
  onMorePress?: (step: StepDetails) => void
  moreButtonTestID: string
}

export const StepCardHeader: React.FC<StepCardHeaderProps> = ({
  step,
  timeShown,
  onAuthorPress,
  onMorePress,
  moreButtonTestID,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { author, source } = step
  const categoryAndTime = getCategoryAndTime(step, t, i18n.language, timeShown)

  return (
    <View style={styles.header}>
      <CardPressable
        style={styles.author}
        onPress={onAuthorPress && (() => onAuthorPress(step))}
        accessibilityLabel={[
          author.displayName,
          ...categoryAndTime,
          ...getStepSourceLabels(source, t),
        ].join(', ')}
        accessibilityHint={t('common.cards.openAuthorHint')}
      >
        <AvatarWithName
          name={author.displayName}
          detail={categoryAndTime.join(' • ')}
          detailMark={<StepSourceMark source={source} />}
          avatarUrl={author.avatarUrl}
          avatarSize="medium"
        />
      </CardPressable>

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
    author: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  })
