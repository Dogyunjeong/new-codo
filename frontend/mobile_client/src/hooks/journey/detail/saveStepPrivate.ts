import { PostService } from '../../../services/PostService'
import { saveFlagOrUndo } from './saveFlagOrUndo'

export const saveStepPrivate = (stepId: string, isPrivate: boolean): Promise<void> =>
  saveFlagOrUndo({
    documentPath: `posts/${stepId}`,
    isOn: isPrivate,
    writeFlag: (isPrivateNow) => PostService.getInstance().setStepPrivate(stepId, isPrivateNow),
  })
