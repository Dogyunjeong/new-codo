import React from 'react'
import { AccessibilityRole, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Avatar } from './Avatar'

export interface ScreenHeaderTitleLinkProps {
  title: string
  onPress: () => void
  /** Where it leads, for screen readers: "Opens the journey" */
  accessibilityHint: string
  /** For a person's name as the title: shows their face in front of it */
  avatar?: { url?: string }
  testID: string
}

/**
 * Screen readers on phones give one element one role, and people jump between
 * headers, so the hint tells that it can be pressed. A browser needs a button
 * inside the header.
 */
const PRESSABLE_ROLE: AccessibilityRole = Platform.OS === 'web' ? 'button' : 'header'

/** The title of a screen that belongs to something else, such as a step's journey. */
export const ScreenHeaderTitleLink: React.FC<ScreenHeaderTitleLinkProps> = ({
  title,
  onPress,
  accessibilityHint,
  avatar,
  testID,
}) => {
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)

  return (
    <View accessibilityRole="header" style={styles.header}>
      <Pressable
        testID={testID}
        onPress={() => onPress()}
        accessibilityRole={PRESSABLE_ROLE}
        accessibilityLabel={title}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      >
        {avatar && <Avatar size="small" src={avatar.url} name={title} />}
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </Pressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // On a phone 390 wide, all the room between the two icon buttons.
    header: {
      flexShrink: 1,
      maxWidth: 294,
    },
    link: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      minWidth: 44,
      minHeight: 44,
    },
    pressed: {
      opacity: 0.7,
    },
    title: {
      ...theme.typography.screenHeader,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
  })
