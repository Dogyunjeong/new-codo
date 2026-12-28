import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { LineExit, LinePosition, LineRow } from '../line'
import type { ShownRelatedPeople } from './relatedPeopleTypes'
import { StackedAvatars } from './StackedAvatars'

interface RelatedPeopleOnLineProps extends ShownRelatedPeople {
  position: LinePosition
  leaves?: LineExit
  isBranchShown: boolean
}

/** Between two steps: a curve leads from the line to who related, and to what they wrote. */
export const RelatedPeopleOnLine: React.FC<RelatedPeopleOnLineProps> = ({
  people,
  text,
  quote,
  pressHint,
  position,
  leaves = position,
  isBranchShown,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <>
      <LineRow
        position={position}
        leaves={quote ? position : leaves}
        curve={isBranchShown ? 'branches' : undefined}
      >
        <CardPressable
          style={[styles.people, isBranchShown && styles.besideBranch]}
          onPress={onPress}
          accessibilityLabel={text}
          accessibilityHint={pressHint}
          testID={testID}
        >
          <StackedAvatars people={people} />
          <Text style={styles.text}>{text}</Text>
        </CardPressable>
      </LineRow>
      {quote !== '' && (
        <LineRow position={position} leaves={leaves}>
          <CardPressable
            style={styles.quote}
            onPress={onPress}
            accessibilityLabel={quote}
            accessibilityHint={pressHint}
          >
            <Text style={styles.quoteText} numberOfLines={3}>
              {quote}
            </Text>
          </CardPressable>
        </LineRow>
      )}
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    people: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    besideBranch: {
      minHeight: 52,
    },
    text: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
    quote: {
      minHeight: 44,
      paddingBottom: theme.spacing.xs,
    },
    quoteText: {
      ...theme.typography.body,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
  })
