import type { TFunction } from 'i18next'
import type { NewStepInspiration } from '../../components/create/newStepTypes'
import { getNextStepQuestion } from '../../components/step-line/getNextStepQuestion'

interface NewStepSituation {
  isFirstStep: boolean
  isSavedPrivately: boolean
  inspiration: NewStepInspiration | null
  lastStepAt: Date | null
}

const getScreenTitle = (isFirstStep: boolean, t: TFunction): string => {
  if (isFirstStep) {
    return t('create.openLine.firstStepScreenTitle')
  }

  return t('create.openLine.screenTitle')
}

/** The step that inspired this one stands right above the question, so it comes first. */
const getQuestion = (
  { isFirstStep, inspiration, lastStepAt }: NewStepSituation,
  t: TFunction
): string => {
  if (inspiration?.moment === 'down') {
    return t('create.openLine.inspiredByDownMomentQuestion')
  }

  if (inspiration) {
    return t('create.openLine.inspiredQuestion')
  }

  if (isFirstStep) {
    return t('create.openLine.firstStepQuestion')
  }

  return getNextStepQuestion(lastStepAt, t)
}

/** A step nobody else can see is saved, not shared. */
const getShareTexts = (isSavedPrivately: boolean, t: TFunction) => {
  if (isSavedPrivately) {
    return {
      shareLabel: t('create.openLine.privateStep.save'),
      sharingLabel: t('create.openLine.privateStep.saving'),
      shareFailedMessage: t('create.openLine.privateStep.saveFailed'),
    }
  }

  return {
    shareLabel: t('create.share'),
    sharingLabel: t('create.sharing'),
    shareFailedMessage: t('create.openLine.shareFailed'),
  }
}

/** The words of the New Step screen that depend on the journey, the audience and the inspiration. */
export const getNewStepTexts = (situation: NewStepSituation, t: TFunction) => ({
  screenTitle: getScreenTitle(situation.isFirstStep, t),
  question: getQuestion(situation, t),
  ...getShareTexts(situation.isSavedPrivately, t),
})
