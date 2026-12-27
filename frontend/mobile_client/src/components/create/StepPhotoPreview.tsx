import { FontAwesome6 } from '@expo/vector-icons'
import { Image } from 'expo-image'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'

interface StepPhotoPreviewProps {
  photoUri: string
  photoIndex: number
  onRemove: () => void
  onUnavailable: () => void
  isDisabled: boolean
}

export const StepPhotoPreview: React.FC<StepPhotoPreviewProps> = ({
  photoUri,
  photoIndex,
  onRemove,
  onUnavailable,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const photoNumber = photoIndex + 1

  return (
    <View testID={createTestIds.photo(photoIndex)} style={styles.photo}>
      <Image
        source={photoUri}
        contentFit="cover"
        onError={onUnavailable}
        accessible
        accessibilityLabel={t('create.photos.photoLabel', { photoNumber })}
        style={styles.image}
      />
      <Pressable
        testID={createTestIds.removePhotoButton(photoIndex)}
        onPress={onRemove}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={t('create.photos.remove', { photoNumber })}
        aria-disabled={isDisabled}
        style={({ pressed }) => [
          styles.removeButton,
          pressed && styles.pressed,
          isDisabled && styles.disabled,
        ]}
      >
        <View style={styles.removeDisc}>
          <FontAwesome6 name="xmark" size={12} color={theme.colors.primaryText} solid />
        </View>
      </Pressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    photo: {
      width: 96,
      height: 96,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surfaceMuted,
      overflow: 'hidden',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    // The touch area is larger than the disc in the corner.
    removeButton: {
      position: 'absolute',
      top: 0,
      right: 0,
      width: 44,
      height: 44,
      alignItems: 'flex-end',
      padding: theme.spacing.xs,
    },
    removeDisc: {
      width: 20,
      height: 20,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
  })
