import { useCallback, useState } from 'react'
import { ProfileService } from '../../services/ProfileService'

export const useUsernameSuggestion = (firstSuggestion: string | undefined) => {
  const [suggestedUsername, setSuggestedUsername] = useState(firstSuggestion)
  const [isMakingSuggestion, setIsMakingSuggestion] = useState(false)

  /** Keeps the current suggestion and returns false when no new one could be made. */
  const makeSuggestion = useCallback(async (): Promise<boolean> => {
    setIsMakingSuggestion(true)

    try {
      setSuggestedUsername(await ProfileService.getInstance().suggestUsername())
      return true
    } catch {
      return false
    } finally {
      setIsMakingSuggestion(false)
    }
  }, [])

  const discardSuggestion = useCallback(() => setSuggestedUsername(undefined), [])

  return { suggestedUsername, isMakingSuggestion, makeSuggestion, discardSuggestion }
}
