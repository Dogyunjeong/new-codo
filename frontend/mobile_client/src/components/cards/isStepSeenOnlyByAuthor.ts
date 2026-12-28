export interface StepPrivacy {
  isPrivate: boolean
  journey: { isPrivate: boolean } | null
}

/** A step is private by its own setting, or because its whole journey is. */
export const isStepSeenOnlyByAuthor = ({ isPrivate, journey }: StepPrivacy): boolean =>
  isPrivate || journey?.isPrivate === true
