import type { TFunction } from 'i18next'

/** Screen readers hear the count only when the limit is near. */
const ANNOUNCED_CHARACTERS_LEFT = 50

/** Null while there is still plenty of room. */
export const getCounterAnnouncement = (
  usedCharacters: number,
  maxCharacters: number,
  t: TFunction
): string | null => {
  if (maxCharacters - usedCharacters > ANNOUNCED_CHARACTERS_LEFT) {
    return null
  }

  return t('create.content.counterLabel', { used: usedCharacters, maxLength: maxCharacters })
}
