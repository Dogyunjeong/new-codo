import type { JourneySummary } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import { Image } from 'expo-image'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getJourneyCategoryIcon } from '../journey/journeyCategoryIcons'

interface JourneyCoverProps {
  journey: JourneySummary
}

const DEFAULT_COVER_COLOR = '#374151'
const ON_COVER_COLOR = '#FFFFFF'

/** The journey's photo, or its emoji or category icon when it has none. */
export const JourneyCover: React.FC<JourneyCoverProps> = ({ journey }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={[styles.cover, { backgroundColor: journey.color ?? DEFAULT_COVER_COLOR }]}>
      {!!journey.coverImageUrl && <Image style={styles.photo} source={journey.coverImageUrl} contentFit="cover" />}
      {!journey.coverImageUrl && !!journey.emoji && <Text style={styles.emoji}>{journey.emoji}</Text>}
      {!journey.coverImageUrl && !journey.emoji && (
        <FontAwesome6 name={getJourneyCategoryIcon(journey.category)} size={40} color={ON_COVER_COLOR} solid />
      )}

      {journey.isPrivate && (
        <View style={styles.lock}>
          <FontAwesome6 name="lock" size={12} color={ON_COVER_COLOR} solid />
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cover: {
      width: '100%',
      aspectRatio: 200 / 192,
      alignItems: 'center',
      justifyContent: 'center',
    },
    photo: {
      ...StyleSheet.absoluteFillObject,
    },
    emoji: {
      fontSize: 48,
      lineHeight: 60,
    },
    lock: {
      position: 'absolute',
      top: theme.spacing.sm,
      right: theme.spacing.sm,
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.full,
      backgroundColor: 'rgba(17, 24, 39, 0.6)',
    },
  })
