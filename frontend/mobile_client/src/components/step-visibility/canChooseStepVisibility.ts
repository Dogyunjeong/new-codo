interface StepInJourney {
  journey: { isPrivate: boolean } | null
}

/** A private journey hides all its steps, and a step without a journey can't be opened again. */
export const canChooseStepVisibility = ({ journey }: StepInJourney): boolean =>
  journey !== null && !journey.isPrivate
