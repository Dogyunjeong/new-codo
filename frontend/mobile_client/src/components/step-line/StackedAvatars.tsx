import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { Avatar } from '../common/Avatar'
import type { StepPerson } from './stepPerson'

export type StackedPerson = Pick<StepPerson, 'name' | 'avatarUrl'>

interface StackedAvatarsProps {
  people: StackedPerson[]
  /** On the grey block of a card, whose color the rings then have */
  isOnInset?: boolean
}

const MAX_AVATARS = 3

/** Up to three small faces that overlap. Screen readers skip them: a text beside them has the names. */
export const StackedAvatars: React.FC<StackedAvatarsProps> = ({ people, isOnInset = false }) => {
  const styles = useThemedStyles(createStyles)

  if (people.length === 0) {
    return null
  }

  return (
    <View
      style={styles.avatars}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {people.slice(0, MAX_AVATARS).map(({ name, avatarUrl }, personIndex) => (
        <View
          key={`${personIndex}-${name}`}
          style={[styles.avatar, isOnInset && styles.avatarOnInset, personIndex > 0 && styles.overlappingAvatar]}
        >
          <Avatar size="small" src={avatarUrl} name={name} />
        </View>
      ))}
    </View>
  )
}

/** The ring in the page's color that keeps overlapping faces apart */
const RING_WIDTH = 2
const OVERLAP = 8

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    avatars: {
      flexDirection: 'row',
      flexShrink: 0,
      // The rings lie outside the faces, so the first face still starts at the row's edge.
      margin: -RING_WIDTH,
    },
    avatar: {
      padding: RING_WIDTH,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    avatarOnInset: {
      backgroundColor: getCardColors(theme).inset,
    },
    overlappingAvatar: {
      marginLeft: -(OVERLAP + 2 * RING_WIDTH),
    },
  })
