import type { StepDetails } from '@base/shared-types'

export type StepKind = 'breakthrough' | 'victory' | 'challenge' | 'step'

type StepFeeling = Pick<StepDetails, 'isMilestone' | 'moment'>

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

const getMomentKinds = (moment: StepDetails['moment']): StepKind[] => {
  switch (moment) {
    case 'up':
      return ['victory']
    case 'down':
      return ['challenge']
    default:
      return []
  }
}

/** Everything the author marked on the step: a milestone, a moment, both, or nothing. */
export const getMarkedStepKinds = ({ isMilestone, moment }: StepFeeling): StepKind[] => {
  const momentKinds = getMomentKinds(moment)

  if (isMilestone) {
    return ['breakthrough', ...momentKinds]
  }

  return momentKinds
}

/** The one kind that names a step in a timeline. A milestone outranks its moment. */
export const getMainStepKind = (step: StepFeeling): StepKind => getMarkedStepKinds(step)[0] ?? 'step'
