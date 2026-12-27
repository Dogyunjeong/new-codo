import type { JourneySummary } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import { Image } from 'expo-image'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getJourneyCategoryIcon } from '../journey/journeyCategoryIcons'

interface JourneyTileProps {
  /** Without it the tile shows a plus, for making a new journey. */
  journey?: JourneySummary
}

const ON_JOURNEY_COLOR = '#FFFFFF'

/** A journey's photo, emoji or category icon as a small square at the start of a row. */
export const JourneyTile: React.FC<JourneyTileProps> = ({ journey }) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  if (!journey) {
    return (
      <View style={styles.tile} aria-hidden>
        <FontAwesome6 name="plus" size={16} color={theme.colors.primaryText} solid />
      </View>
    )
  }

  const { category, coverImageUrl, emoji, color } = journey

  return (
    <View style={[styles.tile, !!color && { backgroundColor: color }]} aria-hidden>
      {!!coverImageUrl && <Image style={styles.photo} source={coverImageUrl} contentFit="cover" />}
      {!coverImageUrl && !!emoji && (
        <Text style={styles.emoji} allowFontScaling={false}>
          {emoji}
        </Text>
      )}
      {!coverImageUrl && !emoji && (
        <FontAwesome6
          name={getJourneyCategoryIcon(category)}
          size={16}
          color={color ? ON_JOURNEY_COLOR : theme.colors.primaryText}
          solid
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tile: {
      width: 40,
      height: 40,
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surfaceMuted,
      overflow: 'hidden',
    },
    photo: {
      ...StyleSheet.absoluteFillObject,
    },
    emoji: {
      fontSize: 20,
      lineHeight: 26,
    },
  })
