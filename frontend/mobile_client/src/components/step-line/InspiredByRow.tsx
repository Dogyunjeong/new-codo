import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { IconButton } from '../common/IconButton'
import { LinePosition, LineRow } from '../line'
import { InspiredByQuote } from './InspiredByQuote'
import { StackedAvatars } from './StackedAvatars'

interface InspiredByRowProps {
  /** Whose step it was, by full name or username */
  authorName: string
  authorAvatarUrl?: string
  /** The start of that step, where there is room for it */
  quote?: string
  /** Where the inspired step sits, which is the row below */
  position: LinePosition
  /** The journey begins with the inspired step, so there is no own line yet to join. */
  isBeforeFirstStep?: boolean
  onPress?: () => void
  /** Takes the inspiration off a step that is still being written */
  onRemovePress?: () => void
  /** The step is being shared, or nothing can change right now */
  isRemoveDisabled?: boolean
  removeButtonTestID?: string
  testID?: string
}

/** The step of someone else that led to the one below. Its grey line joins the author's own. */
export const InspiredByRow: React.FC<InspiredByRowProps> = ({
  authorName,
  authorAvatarUrl,
  quote = '',
  position,
  isBeforeFirstStep = false,
  onPress,
  onRemovePress,
  isRemoveDisabled = false,
  removeButtonTestID,
  testID,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const name = authorName.trim()
  const shownQuote = quote.trim()

  if (name === '') {
    return null
  }

  return (
    <>
      <LineRow
        position={position}
        leaves={isBeforeFirstStep ? 'none' : position}
        curve="joins"
        contentStyle={styles.row}
      >
        <CardPressable
          style={styles.author}
          onPress={onPress}
          accessibilityLabel={t('common.stepLine.inspiredBy', { name })}
          accessibilityHint={t('common.cards.openStepHint')}
          testID={testID}
        >
          <StackedAvatars people={[{ name, avatarUrl: authorAvatarUrl }]} />
          <Text style={styles.authorText}>{t('common.stepLine.inspiredBy', { name })}</Text>
        </CardPressable>
        {onRemovePress && (
          <IconButton
            testID={removeButtonTestID}
            disabled={isRemoveDisabled}
            style={styles.removeButton}
            iconName="xmark"
            accessibilityLabel={t('common.stepLine.removeInspiration', { name })}
            onPress={onRemovePress}
          />
        )}
      </LineRow>
      {shownQuote !== '' && (
        <InspiredByQuote
          quote={shownQuote}
          position={position}
          isBeforeFirstStep={isBeforeFirstStep}
          onPress={onPress}
        />
      )}
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    author: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    authorText: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
    removeButton: {
      marginRight: -theme.spacing.md,
    },
  })
