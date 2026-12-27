import * as ImagePicker from 'expo-image-picker'
import { Platform } from 'react-native'
import { shrinkPhotoInBrowser } from './shrinkPhotoInBrowser'

export type PickedPhotos =
  | { status: 'picked'; photoUris: string[]; hasUnreadablePhotos: boolean }
  | { status: 'cameraRefused'; canAskAgain: boolean }

export interface StepPhotoSource {
  /** Null where no camera is offered */
  takePhoto: (() => Promise<PickedPhotos>) | null
  /** May return more than `maxCount` photos: browsers have no limit to set. */
  choosePhotos: (maxCount: number) => Promise<PickedPhotos>
}

/**
 * Any quality below 1 makes the phone write a new, smaller JPEG. On Android that
 * is also what turns HEIC photos into JPEG.
 */
const PHONE_PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.7,
}

const toPickedPhotos = ({ assets }: ImagePicker.ImagePickerResult): PickedPhotos => ({
  status: 'picked',
  photoUris: (assets ?? []).map((asset) => asset.uri),
  hasUnreadablePhotos: false,
})

const takePhotoOnPhone = async (): Promise<PickedPhotos> => {
  const { granted, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync()

  if (!granted) {
    return { status: 'cameraRefused', canAskAgain }
  }

  return toPickedPhotos(await ImagePicker.launchCameraAsync(PHONE_PHOTO_OPTIONS))
}

/** The system picker hands over only the chosen photos, so it needs no permission. */
const choosePhotosOnPhone = async (maxCount: number): Promise<PickedPhotos> =>
  toPickedPhotos(
    await ImagePicker.launchImageLibraryAsync({
      ...PHONE_PHOTO_OPTIONS,
      allowsMultipleSelection: true,
      selectionLimit: maxCount,
      orderedSelection: true,
      // iOS returns HEIC files untouched, whatever the quality, unless asked for a
      // compatible format. Many browsers and Android phones cannot show HEIC.
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    })
  )

const choosePhotosInBrowser = async (): Promise<PickedPhotos> => {
  // Nothing may be awaited before this: browsers open the file window only during a press.
  const { assets } = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
  })
  const shrunkPhotos = await Promise.allSettled(
    (assets ?? []).map((asset) => shrinkPhotoInBrowser(asset.uri))
  )

  return {
    status: 'picked',
    photoUris: shrunkPhotos.flatMap((photo) => (photo.status === 'fulfilled' ? [photo.value] : [])),
    hasUnreadablePhotos: shrunkPhotos.some((photo) => photo.status === 'rejected'),
  }
}

const phonePhotoSource: StepPhotoSource = {
  takePhoto: takePhotoOnPhone,
  choosePhotos: choosePhotosOnPhone,
}

const browserPhotoSource: StepPhotoSource = {
  takePhoto: null,
  choosePhotos: choosePhotosInBrowser,
}

/**
 * The only place where photos differ per platform. A browser has no camera screen
 * to open: on a computer the picker's "camera" is the same file window as the
 * gallery, and on a phone that window already offers the camera. The browser also
 * ignores the picker's quality and limit, so photos are shrunk after picking.
 */
const getStepPhotoSource = (): StepPhotoSource => {
  if (Platform.OS === 'web') {
    return browserPhotoSource
  }

  return phonePhotoSource
}

export const stepPhotoSource = getStepPhotoSource()
