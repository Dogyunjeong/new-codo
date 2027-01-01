import type { StepDetails } from '@base/shared-types'
import type { TFunction } from 'i18next'

/** "from Woojoolearn" for a step from a partner app, or nothing. For the labels of screen readers. */
export const getStepSourceLabels = (source: StepDetails['source'], t: TFunction): string[] => {
  if (!source) {
    return []
  }

  return [t(`common.step.source.${source}`)]
}
