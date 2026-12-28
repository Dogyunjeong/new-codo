import { useCallback, useState } from 'react'

/** `reported` is what the report sheet changes to, so both are one modal. */
export type StepMenuPanel = 'menu' | 'report' | 'reported' | 'block' | 'visibility' | 'delete'

interface PanelState {
  /** The panel on screen, also while it closes */
  panel: StepMenuPanel
  /** Opens as soon as `panel` is gone */
  nextPanel: StepMenuPanel | null
}

const FIRST_PANEL: PanelState = { panel: 'menu', nextPanel: null }

/**
 * Shows the step menu's sheets and dialogs one after the other.
 *
 * On iOS every modal is a screen of its own, and iOS drops a request to open or
 * close one while another is still moving. The sheet that is left over then
 * covers the app without being visible, and nothing can be pressed anymore. So
 * a panel only opens after `handlePanelGone`: the earlier one has really left.
 */
export const useStepMenuPanels = (isOpen: boolean, stepId?: string) => {
  const [panelState, setPanelState] = useState(FIRST_PANEL)
  const [lastMenu, setLastMenu] = useState({ isOpen, stepId })

  if (isOpen !== lastMenu.isOpen || stepId !== lastMenu.stepId) {
    setLastMenu({ isOpen, stepId })

    // Not on closing, because the panel would change while it fades out.
    if (isOpen) {
      setPanelState(FIRST_PANEL)
    }
  }

  const { panel, nextPanel } = panelState
  const isChangingPanel = isOpen && nextPanel !== null
  const isPanelVisible = isOpen && nextPanel === null

  /** Closes this panel, and then opens the other one. */
  const openAfterThisPanel = useCallback(
    (panelToOpen: StepMenuPanel) =>
      setPanelState((currentState) => ({ ...currentState, nextPanel: panelToOpen })),
    [],
  )

  /** The open report sheet stays, with other content. */
  const showReported = useCallback(
    () => setPanelState({ panel: 'reported', nextPanel: null }),
    [],
  )

  const handlePanelGone = useCallback(
    () =>
      setPanelState((currentState) => {
        // Not `currentState`: React queues even a result that changes nothing, and
        // can apply it after the reset above. The menu would open on the old panel.
        if (!currentState.nextPanel) {
          return FIRST_PANEL
        }

        return { panel: currentState.nextPanel, nextPanel: null }
      }),
    [],
  )

  return {
    panel,
    isPanelVisible,
    isChangingPanel,
    openAfterThisPanel,
    showReported,
    handlePanelGone,
  }
}
