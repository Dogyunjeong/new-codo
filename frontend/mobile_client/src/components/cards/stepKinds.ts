import type { StepDetails } from '@base/shared-types'

type StepKind = 'breakthrough' | 'victory' | 'challenge' | 'step'

const STEP_KIND_ICONS = {
  breakthrough: 'trophy',
  victory: 'arrow-trend-up',
  challenge: 'mountain',
  step: 'door-open',
} as const

const STEP_KIND_LABEL_KEYS = {
  breakthrough: 'common.cards.stepKinds.breakthrough',
  victory: 'common.cards.stepKinds.victory',
  challenge: 'common.cards.stepKinds.challenge',
  step: 'common.cards.stepKinds.step',
} as const

export const getStepKindIcon = (stepKind: StepKind) => STEP_KIND_ICONS[stepKind]

export const getStepKindLabelKey = (stepKind: StepKind) => STEP_KIND_LABEL_KEYS[stepKind]

/** The one kind that names a step in a timeline. A milestone outranks its moment. */
export const getMainStepKind = ({
  isMilestone,
  moment,
}: Pick<StepDetails, 'isMilestone' | 'moment'>): StepKind => {
  if (isMilestone) {
    return 'breakthrough'
  }

  switch (moment) {
    case 'up':
      return 'victory'
    case 'down':
      return 'challenge'
    default:
      return 'step'
  }
}
