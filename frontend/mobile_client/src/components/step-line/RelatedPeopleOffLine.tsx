import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import type { ShownRelatedPeople } from './relatedPeopleTypes'
import { StackedAvatars } from './StackedAvatars'

/** Under a journey's short line: the faces, with who related and what they wrote beside them. */
export const RelatedPeopleOffLine: React.FC<ShownRelatedPeople> = ({
  people,
  text,
  quote,
  pressHint,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <CardPressable
      style={styles.row}
      onPress={onPress}
      accessibilityLabel={[text, quote].filter(Boolean).join('. ')}
      accessibilityHint={pressHint}
      testID={testID}
    >
      <StackedAvatars people={people} />
      <View style={styles.texts}>
        <Text style={styles.text}>{text}</Text>
        {quote !== '' && (
          <Text style={styles.quote} numberOfLines={2}>
            {quote}
          </Text>
        )}
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    texts: {
      flex: 1,
      gap: 2,
      // Level with the middle of the 24px faces
      paddingTop: theme.spacing.xs,
    },
    text: {
      ...theme.typography.caption,
      color: theme.colors.primaryText,
    },
    quote: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
