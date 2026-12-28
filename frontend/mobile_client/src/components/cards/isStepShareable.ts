interface StepPrivacy {
  isPrivate: boolean
  journey: { isPrivate: boolean } | null
}

/** Nobody else can open a private step, or one in a private journey. */
export const isStepShareable = ({ isPrivate, journey }: StepPrivacy): boolean =>
  !isPrivate && !journey?.isPrivate
