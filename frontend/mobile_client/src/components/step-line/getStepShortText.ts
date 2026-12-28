import type { TFunction } from 'i18next'

export interface StepWords {
  /** Empty for a step with only photos or a link */
  text: string
  hasPhotos: boolean
}

/** The words of a step where its photos and link don't show, or what it holds instead of words. */
export const getStepShortText = ({ text, hasPhotos }: StepWords, t: TFunction): string => {
  const words = text.trim()

  if (words) {
    return words
  }

  if (hasPhotos) {
    return t('common.stepLine.photoStep')
  }

  return t('common.stepLine.linkStep')
}
