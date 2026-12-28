import { Image } from 'expo-image'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from './CardPressable'

interface StepPhotosProps {
  photoUrls: string[]
  onPhotoPress?: (photoIndex: number) => void
}

/** One photo fills the width, two share it, and more become a row that scrolls sideways. */
export const StepPhotos: React.FC<StepPhotosProps> = ({ photoUrls, onPhotoPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  if (photoUrls.length === 0) {
    return null
  }

  if (photoUrls.length === 1) {
    return (
      <CardPressable
        style={styles.widePhoto}
        onPress={onPhotoPress && (() => onPhotoPress(0))}
        accessibilityLabel={t('common.cards.photo')}
      >
        <Image style={styles.image} source={photoUrls[0]} contentFit="cover" />
      </CardPressable>
    )
  }

  const photos = photoUrls.map((photoUrl, photoIndex) => (
    <CardPressable
      key={`${photoIndex}-${photoUrl}`}
      style={[styles.smallPhoto, photoUrls.length === 2 ? styles.halfWidth : styles.square]}
      onPress={onPhotoPress && (() => onPhotoPress(photoIndex))}
      accessibilityLabel={t('common.cards.photoOfTotal', {
        photoNumber: photoIndex + 1,
        photosTotal: photoUrls.length,
      })}
    >
      <Image style={styles.image} source={photoUrl} contentFit="cover" />
    </CardPressable>
  ))

  if (photoUrls.length === 2) {
    return <View style={styles.pair}>{photos}</View>
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
      {photos}
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    widePhoto: {
      width: '100%',
      height: 192,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surfaceMuted,
      overflow: 'hidden',
    },
    pair: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    thumbnails: {
      gap: theme.spacing.sm,
    },
    smallPhoto: {
      height: 96,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surfaceMuted,
      overflow: 'hidden',
    },
    halfWidth: {
      flex: 1,
    },
    square: {
      width: 96,
    },
    image: {
      width: '100%',
      height: '100%',
    },
  })
