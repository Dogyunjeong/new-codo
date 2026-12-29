import { useTranslation } from 'react-i18next'
import { getCounterAnnouncement } from './getCounterAnnouncement'
import { useIosAnnouncement } from './useIosAnnouncement'
import type { StepPhotoNotice } from './useStepPhotos'

const TYPING_PAUSE_MS = 1000

interface MediaToolbarAnnouncementsOptions {
  photoNotice: StepPhotoNotice | null
  usedCharacters: number
  maxCharacters: number
}

/**
 * Belongs in a component that stays: the toolbar is built anew each time the keyboard opens or
 * closes, and would read the same message again.
 */
export const useMediaToolbarAnnouncements = ({
  photoNotice,
  usedCharacters,
  maxCharacters,
}: MediaToolbarAnnouncementsOptions) => {
  const { t } = useTranslation()

  useIosAnnouncement(photoNotice?.message ?? null)
  useIosAnnouncement(getCounterAnnouncement(usedCharacters, maxCharacters, t), TYPING_PAUSE_MS)
}
