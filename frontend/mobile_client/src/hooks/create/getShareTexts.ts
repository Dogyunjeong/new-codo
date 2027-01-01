import type { TFunction } from 'i18next'

export interface ShareTexts {
  shareLabel: string
  sharingLabel: string
  shareFailedMessage: string
}

/** A step nobody else can see is saved, not shared. */
export const getShareTexts = (isSavedPrivately: boolean, t: TFunction): ShareTexts => {
  if (isSavedPrivately) {
    return {
      shareLabel: t('create.privateStep.save'),
      sharingLabel: t('create.privateStep.saving'),
      shareFailedMessage: t('create.privateStep.saveFailed'),
    }
  }

  return {
    shareLabel: t('create.share'),
    sharingLabel: t('create.sharing'),
    shareFailedMessage: t('create.shareFailed'),
  }
}
