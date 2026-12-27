import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { STEP_PHOTOS_MAX_COUNT } from '../../components/create/newStepTypes'
import { PickedPhotos, stepPhotoSource } from './stepPhotoSource'

export interface StepPhotoNotice {
  message: string
  /** True when the phone no longer asks, so only its settings can allow it. */
  canOpenSettings: boolean
}

interface UseStepPhotosOptions {
  photoUris: string[]
  onChangePhotoUris: (photoUris: string[]) => void
}

export interface StepPhotos {
  isCameraOffered: boolean
  takePhoto: () => Promise<void>
  choosePhotos: () => Promise<void>
  removePhoto: (photoIndex: number) => void
  /** For a photo that can no longer be read, for example from an old draft */
  removeUnavailablePhoto: (photoUri: string) => void
  canAddPhotos: boolean
  /** From opening the camera or picker until its photos are in the step */
  isAddingPhotos: boolean
  notice: StepPhotoNotice | null
}

export const useStepPhotos = ({
  photoUris,
  onChangePhotoUris,
}: UseStepPhotosOptions): StepPhotos => {
  const { t } = useTranslation()
  const [notice, setNotice] = useState<StepPhotoNotice | null>(null)
  const [isAddingPhotos, setIsAddingPhotos] = useState(false)
  // A second press can come before the state above is rendered.
  const isAddingPhotosRef = useRef(false)
  // The photos can change while the picker is open, so its result is added to the latest ones.
  const latestRef = useRef({ photoUris, onChangePhotoUris })

  useLayoutEffect(() => {
    latestRef.current = { photoUris, onChangePhotoUris }
  }, [photoUris, onChangePhotoUris])

  const showMessage = (message: string) => setNotice({ message, canOpenSettings: false })

  /** Several changes can come before the next render, so each one starts from the one before. */
  const changePhotoUris = (changedPhotoUris: string[]) => {
    latestRef.current.photoUris = changedPhotoUris
    latestRef.current.onChangePhotoUris(changedPhotoUris)
  }

  const addPhotoUris = (addedPhotoUris: string[]) => {
    if (addedPhotoUris.length === 0) {
      return
    }

    const allPhotoUris = [...latestRef.current.photoUris, ...addedPhotoUris]
    changePhotoUris(allPhotoUris.slice(0, STEP_PHOTOS_MAX_COUNT))

    if (allPhotoUris.length > STEP_PHOTOS_MAX_COUNT) {
      showMessage(t('create.photos.limitReached', { maxCount: STEP_PHOTOS_MAX_COUNT }))
    }
  }

  const handlePickedPhotos = (pickedPhotos: PickedPhotos) => {
    if (pickedPhotos.status === 'cameraRefused') {
      setNotice({
        message: t('create.photos.cameraRefused'),
        canOpenSettings: !pickedPhotos.canAskAgain,
      })
      return
    }

    addPhotoUris(pickedPhotos.photoUris)

    if (pickedPhotos.hasUnreadablePhotos) {
      showMessage(t('create.photos.unreadable'))
    }
  }

  const addPhotosFrom = async (
    pickPhotos: (maxCount: number) => Promise<PickedPhotos>,
    failedMessage: string
  ) => {
    const freePlacesCount = STEP_PHOTOS_MAX_COUNT - latestRef.current.photoUris.length

    if (isAddingPhotosRef.current || freePlacesCount <= 0) {
      return
    }

    isAddingPhotosRef.current = true
    setIsAddingPhotos(true)
    setNotice(null)

    try {
      handlePickedPhotos(await pickPhotos(freePlacesCount))
    } catch {
      showMessage(failedMessage)
    } finally {
      isAddingPhotosRef.current = false
      setIsAddingPhotos(false)
    }
  }

  const takePhoto = async () => {
    if (!stepPhotoSource.takePhoto) {
      return
    }

    await addPhotosFrom(stepPhotoSource.takePhoto, t('create.photos.cameraFailed'))
  }

  const choosePhotos = () =>
    addPhotosFrom(stepPhotoSource.choosePhotos, t('create.photos.libraryFailed'))

  const removePhoto = (removedPhotoIndex: number) => {
    setNotice(null)
    changePhotoUris(
      latestRef.current.photoUris.filter((_, photoIndex) => photoIndex !== removedPhotoIndex)
    )
  }

  const removeUnavailablePhoto = (unavailablePhotoUri: string) => {
    if (!latestRef.current.photoUris.includes(unavailablePhotoUri)) {
      return
    }

    changePhotoUris(
      latestRef.current.photoUris.filter((photoUri) => photoUri !== unavailablePhotoUri)
    )
    showMessage(t('create.photos.photoUnavailable'))
  }

  return {
    isCameraOffered: stepPhotoSource.takePhoto !== null,
    takePhoto,
    choosePhotos,
    removePhoto,
    removeUnavailablePhoto,
    canAddPhotos: photoUris.length < STEP_PHOTOS_MAX_COUNT,
    isAddingPhotos,
    notice,
  }
}
