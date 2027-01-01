/** Longer than the fade of a sheet or dialog, which takes about 300 ms */
const MODAL_MOVE_MS = 500

export interface ModalTurnState {
  isModalOpen: boolean
  /** When a modal was last asked to open, or last began to close. Null before the first one. */
  lastMovedAt: number | null
}

/** Whether no modal is on screen, and none is on its way in or out. */
export const canOpenModal = ({ isModalOpen, lastMovedAt }: ModalTurnState, now: number) => {
  if (isModalOpen) {
    return false
  }

  if (lastMovedAt === null) {
    return true
  }

  // The device's clock can be set back, and must not keep the modals closed until then.
  return Math.abs(now - lastMovedAt) >= MODAL_MOVE_MS
}
