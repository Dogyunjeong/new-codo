import type { JourneyCategory } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import { Image } from 'expo-image'
import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { getJourneyCategoryIcon } from './journeyCategoryIcons'

interface JourneyCoverImageProps {
  journey: {
    coverImageUrl?: string
    category: JourneyCategory
    color?: string
  }
  height: number
}

// The same in light and dark, because a photo covers it.
const DEFAULT_COVER_COLOR = '#374151'
const ON_COVER_COLOR = '#FFFFFF'

const LARGE_COVER_MIN_HEIGHT = 192

const getIconSize = (coverHeight: number): number => {
  if (coverHeight >= LARGE_COVER_MIN_HEIGHT) {
    return 40
  }

  return 32
}

/** The journey's photo, or its category icon when it has none or the photo can't load. */
export const JourneyCoverImage: React.FC<JourneyCoverImageProps> = ({ journey, height }) => {
  const [failedImageUrl, setFailedImageUrl] = useState<string>()
  const { coverImageUrl, category, color } = journey
  const isPhotoShown = Boolean(coverImageUrl) && coverImageUrl !== failedImageUrl

  return (
    <View
      aria-hidden
      style={[styles.cover, { height, backgroundColor: color ?? DEFAULT_COVER_COLOR }]}
    >
      {isPhotoShown && (
        <Image
          style={StyleSheet.absoluteFill}
          source={coverImageUrl}
          contentFit="cover"
          onError={() => setFailedImageUrl(coverImageUrl)}
        />
      )}
      {!isPhotoShown && (
        <FontAwesome6
          name={getJourneyCategoryIcon(category)}
          size={getIconSize(height)}
          color={ON_COVER_COLOR}
          solid
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  cover: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
})
