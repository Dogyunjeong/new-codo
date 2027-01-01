import type { TFunction } from 'i18next'
import { STEP_CONTENT_MAX_LENGTH } from '../../components/create/newStepTypes'

/** Screen readers hear the count only when the limit is near. */
const ANNOUNCED_CHARACTERS_LEFT = 50

/** Null while there is still plenty of room. */
export const getCounterAnnouncement = (usedCharacters: number, t: TFunction): string | null => {
  if (STEP_CONTENT_MAX_LENGTH - usedCharacters > ANNOUNCED_CHARACTERS_LEFT) {
    return null
  }

  return t('create.content.counterLabel', {
    used: usedCharacters,
    maxLength: STEP_CONTENT_MAX_LENGTH,
  })
}
