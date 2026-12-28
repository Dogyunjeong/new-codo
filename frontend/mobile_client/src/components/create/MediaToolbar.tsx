import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { StepPhotos } from '../../hooks/create/useStepPhotos'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from '../common/IconButton'
import { createTestIds } from './createTestIds'
import { StepContentCounter } from './StepContentCounter'
import { StepPhotoNoticeBox } from './StepPhotoNoticeBox'

interface MediaToolbarProps {
  /** The result of `useStepPhotos` */
  photos: StepPhotos
  onAddLink: () => void
  isDisabled: boolean
  usedCharacters: number
  maxCharacters: number
}

export const MediaToolbar: React.FC<MediaToolbarProps> = ({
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
    <View>
      {photos.notice && (
        <View style={styles.notice}>
          <StepPhotoNoticeBox notice={photos.notice} isDisabled={isDisabled} />
        </View>
      )}
      <View style={styles.tools}>
        {photos.isCameraOffered && (
          <IconButton
            testID={createTestIds.cameraButton}
            iconName="camera"
            accessibilityLabel={t('create.photos.take')}
            onPress={photos.takePhoto}
            disabled={isAddingPhotosDisabled}
          />
        )}
        <IconButton
          testID={createTestIds.galleryButton}
          iconName="image"
          accessibilityLabel={t('create.photos.choose')}
          onPress={photos.choosePhotos}
          disabled={isAddingPhotosDisabled}
        />
        <IconButton
          testID={createTestIds.linkButton}
          iconName="link"
          accessibilityLabel={t('create.link.add')}
          onPress={onAddLink}
          disabled={isDisabled}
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
    notice: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.md,
    },
    tools: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingLeft: theme.spacing.xs,
      paddingRight: theme.spacing.lg,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
  })
