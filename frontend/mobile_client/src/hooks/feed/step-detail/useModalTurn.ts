import { useCallback, useEffect, useMemo, useRef } from 'react'
import { canOpenModal, ModalTurnState } from './modalTurn'

export interface ModalTurn {
  /** Runs `openModal`, or does nothing while another modal is open or moving. */
  openInTurn: (openModal: () => void) => void
  setIsModalOpen: (isModalOpen: boolean) => void
}

/**
 * Lets the step screen open one modal at a time.
 *
 * iOS drops a request to open or close a modal while another is still moving,
 * and the sheet that is left over covers the app without being visible. The
 * state is a ref, so that a second press counts even before the next render.
 */
export const useModalTurn = (): ModalTurn => {
  const turnState = useRef<ModalTurnState>({ isModalOpen: false, lastMovedAt: null })

  const openInTurn = useCallback((openModal: () => void) => {
    const now = Date.now()

    if (!canOpenModal(turnState.current, now)) {
      return
    }

    turnState.current = { isModalOpen: false, lastMovedAt: now }
    openModal()
  }, [])

  const setIsModalOpen = useCallback((isModalOpen: boolean) => {
    turnState.current = { isModalOpen, lastMovedAt: Date.now() }
  }, [])

  return useMemo(() => ({ openInTurn, setIsModalOpen }), [openInTurn, setIsModalOpen])
}

/** Keeps the turn while a modal is open. It ends however the modal closes, also with its screen. */
export const useHoldModalTurn = ({ setIsModalOpen }: ModalTurn, isModalOpen: boolean) => {
  useEffect(() => {
    if (!isModalOpen) {
      return
    }

    setIsModalOpen(true)

    return () => setIsModalOpen(false)
  }, [isModalOpen, setIsModalOpen])
}
