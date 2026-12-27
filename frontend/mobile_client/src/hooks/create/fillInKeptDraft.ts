import type { NewStepDraft, NewStepFormValues } from '../../components/create/newStepTypes'

/** The part of the form that a kept draft fills in */
interface DraftFields {
  stepId: string
  values: NewStepFormValues
}

interface FillInOptions {
  draft: NewStepDraft | null
  /** The modal was opened from a step, which then goes before the draft's inspiration. */
  hasInspirationPreset: boolean
}

export const fillInKeptDraft = (
  { stepId, values }: DraftFields,
  { draft, hasInspirationPreset }: FillInOptions
): DraftFields => {
  if (!draft) {
    return { stepId, values: { ...values, journeyId: null } }
  }

  const { stepId: draftStepId, ...draftValues } = draft

  return {
    // An earlier try may have saved the step under the draft's id.
    stepId: draftStepId ?? stepId,
    values: {
      ...draftValues,
      // Only the person's own choice goes here; the draft's journey is a suggestion.
      journeyId: null,
      // The preset may already have arrived.
      inspiration: hasInspirationPreset ? values.inspiration : draftValues.inspiration,
    },
  }
}
