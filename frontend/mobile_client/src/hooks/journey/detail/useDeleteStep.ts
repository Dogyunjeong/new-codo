import { useCallback, useState } from 'react'
import { PostService } from '../../../services/PostService'

/** `deleteStep` resolves to false when the step could not be deleted. */
export const useDeleteStep = () => {
  const [isDeleting, setIsDeleting] = useState(false)

  const deleteStep = useCallback(async (stepId: string): Promise<boolean> => {
    setIsDeleting(true)

    try {
      await PostService.getInstance().deleteStep(stepId)
      return true
    } catch {
      return false
    } finally {
      setIsDeleting(false)
    }
  }, [])

  return { isDeleting, deleteStep }
}
