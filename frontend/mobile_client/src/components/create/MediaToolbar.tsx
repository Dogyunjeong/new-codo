import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { StepPhotos } from '../../hooks/create/useStepPhotos'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from '../common/IconButton'
import { createTestIds } from './createTestIds'
import { StepContentCounter } from './StepContentCounter'
import type { MediaToolbarPlace } from './mediaToolbarPlace'
import { StepPhotoNoticeBox } from './StepPhotoNoticeBox'

interface MediaToolbarProps {
  place: MediaToolbarPlace
  /** The result of `useStepPhotos` */
  photos: StepPhotos
  onAddLink: () => void
  isDisabled: boolean
  usedCharacters: number
  maxCharacters: number
}

export const MediaToolbar: React.FC<MediaToolbarProps> = ({
  place,
  photos,
  onAddLink,
  isDisabled,
  usedCharacters,
  maxCharacters,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const isAddingPhotosDisabled = isDisabled || photos.isAddingPhotos || !photos.canAddPhotos

  return (
    <View style={[styles.toolbar, place === 'aboveKeyboard' && styles.aboveKeyboard]}>
      {photos.notice && <StepPhotoNoticeBox notice={photos.notice} isDisabled={isDisabled} />}
      <View style={styles.tools}>
        {photos.isCameraOffered && (
          <IconButton
            testID={createTestIds.cameraButton}
            iconName="camera"
            accessibilityLabel={t('create.photos.take')}
            onPress={photos.takePhoto}
            disabled={isAddingPhotosDisabled}
            style={styles.tool}
          />
        )}
        <IconButton
          testID={createTestIds.linkButton}
          iconName="link"
          accessibilityLabel={t('create.link.add')}
          onPress={onAddLink}
          disabled={isDisabled}
          style={styles.tool}
        />
        <IconButton
          testID={createTestIds.galleryButton}
          iconName="image"
          accessibilityLabel={t('create.photos.choose')}
          onPress={photos.choosePhotos}
          disabled={isAddingPhotosDisabled}
          style={styles.tool}
        />
        {usedCharacters > 0 && (
          <StepContentCounter usedCharacters={usedCharacters} maxCharacters={maxCharacters} />
        )}
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    toolbar: {
      gap: theme.spacing.md,
    },
    aboveKeyboard: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    tools: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    tool: {
      width: 48,
      height: 48,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surfaceMuted,
    },
  })
