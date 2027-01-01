import { PostService } from '../../../services/PostService'
import { saveFlagOrUndo } from './saveFlagOrUndo'

export const saveStepSaved = (stepId: string, isSaved: boolean): Promise<void> =>
  saveFlagOrUndo({
    documentPath: `savedSteps/${stepId}`,
    isOn: isSaved,
    writeFlag: (isSavedNow) => PostService.getInstance().setStepSaved(stepId, isSavedNow),
  })
