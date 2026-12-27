import { useState } from 'react'
import type { StepDetails } from '@base/shared-types'

/**
 * Which step's menu is open. The step stays after closing, so the sheet keeps
 * its content while it fades out.
 */
export const useStepMenu = () => {
  const [menuStep, setMenuStep] = useState<StepDetails>()
  const [isMenuVisible, setIsMenuVisible] = useState(false)

  const openMenu = (step: StepDetails) => {
    setMenuStep(step)
    setIsMenuVisible(true)
  }

  return { menuStep, isMenuVisible, openMenu, closeMenu: () => setIsMenuVisible(false) }
}
