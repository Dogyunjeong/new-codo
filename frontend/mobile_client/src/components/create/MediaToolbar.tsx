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
  contentLength: number
}

export const MediaToolbar: React.FC<MediaToolbarProps> = ({
  photos,
  onAddLink,
  isDisabled,
  contentLength,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const isAddingPhotosDisabled = isDisabled || photos.isAddingPhotos || !photos.canAddPhotos

  return (
    <View style={styles.container}>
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
        {contentLength > 0 && <StepContentCounter contentLength={contentLength} />}
      </View>
      {photos.notice && <StepPhotoNoticeBox notice={photos.notice} isDisabled={isDisabled} />}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      gap: theme.spacing.md,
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
