import React from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { StepPhotoPreview } from './StepPhotoPreview'

interface StepPhotoStripProps {
  photoUris: string[]
  onRemovePhoto: (photoIndex: number) => void
  /** The photo can no longer be read, for example because the phone cleared its cache. */
  onPhotoUnavailable: (photoUri: string) => void
  isDisabled: boolean
}

/** Four photos are wider than a phone, so the row scrolls sideways. */
export const StepPhotoStrip: React.FC<StepPhotoStripProps> = ({
  photoUris,
  onRemovePhoto,
  onPhotoUnavailable,
  isDisabled,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.strip}
      contentContainerStyle={styles.photos}
    >
      {photoUris.map((photoUri, photoIndex) => (
        <StepPhotoPreview
          key={`${photoIndex}-${photoUri}`}
          photoUri={photoUri}
          photoIndex={photoIndex}
          onRemove={() => onRemovePhoto(photoIndex)}
          onUnavailable={() => onPhotoUnavailable(photoUri)}
          isDisabled={isDisabled}
        />
      ))}
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    strip: {
      flexGrow: 0,
    },
    photos: {
      gap: theme.spacing.sm,
    },
  })
