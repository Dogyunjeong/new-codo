/**
 * The created step that was last shown as just added. It is kept outside the
 * page, so that opening the journey again does not celebrate the step again.
 */
let lastShownStepId: string | null = null
const listeners = new Set<() => void>()

export const getLastShownStepId = () => lastShownStepId

export const markStepShown = (stepId: string) => {
  lastShownStepId = stepId
  listeners.forEach((listener) => listener())
}

export const subscribeToShownStep = (listener: () => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}
