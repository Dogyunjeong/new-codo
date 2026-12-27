import { useIsFocused } from '@react-navigation/native'
import { useEffect, useState } from 'react'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { useOnProfileChanged } from './profileChanges'

/**
 * Runs `load` when the screen opens, each time the person comes back to it, and
 * when a step was added or a profile changed while it is open. Changes behind
 * other screens wait until this one is in front again.
 *
 * `load` must be stable: a new function loads again.
 */
export const useProfileReload = (load: () => void) => {
  const isFocused = useIsFocused()
  const { createdStepsCount } = useAddStepModal()
  const [profileChangesCount, setProfileChangesCount] = useState(0)

  useOnProfileChanged(() => setProfileChangesCount((count) => count + 1))

  useEffect(() => {
    if (isFocused) {
      load()
    }
  }, [isFocused, load, createdStepsCount, profileChangesCount])
}
