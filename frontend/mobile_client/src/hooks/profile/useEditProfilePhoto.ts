import * as ImagePicker from 'expo-image-picker'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'

export type PhotoSource = 'camera' | 'gallery'

/** The same limit as storage.rules */
const MAX_PHOTO_MEGABYTES = 10
const MAX_PHOTO_BYTES = MAX_PHOTO_MEGABYTES * 1024 * 1024

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
}

/** Lets a person take or choose a square photo, and says so when a photo can't be used. */
export const useEditProfilePhoto = (onPhotoChosen: (localPhotoUri: string) => void) => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const showError = (message: string) => showToast({ message, variant: 'error' })

  const acceptPhoto = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) {
      return
    }

    const [photo] = result.assets

    // The browser's file dialog also offers files that are not pictures.
    if (photo.type !== 'image') {
      showError(t('profile.edit.photo.unreadable'))
      return
    }

    if (photo.fileSize !== undefined && photo.fileSize >= MAX_PHOTO_BYTES) {
      showError(t('profile.edit.photo.tooLarge', { maxMegabytes: MAX_PHOTO_MEGABYTES }))
      return
    }

    onPhotoChosen(photo.uri)
  }

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync()

      if (!permission.granted) {
        showError(t('profile.edit.photo.cameraNotAllowed'))
        return
      }

      acceptPhoto(await ImagePicker.launchCameraAsync(PICKER_OPTIONS))
    } catch {
      showError(t('profile.edit.photo.cameraFailed'))
    }
  }

  // The system's photo picker needs no permission: the app only gets the chosen photo.
  const chooseFromGallery = async () => {
    try {
      acceptPhoto(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS))
    } catch {
      showError(t('profile.edit.photo.galleryFailed'))
    }
  }

  const pickPhoto = (source: PhotoSource) => {
    switch (source) {
      case 'camera':
        return takePhoto()
      case 'gallery':
        return chooseFromGallery()
    }
  }

  return { pickPhoto }
}
