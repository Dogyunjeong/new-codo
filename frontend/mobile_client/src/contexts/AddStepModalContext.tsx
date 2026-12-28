import React, { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react'

export interface AddStepModalParams {
  /** The journey that is already selected when the modal opens */
  journeyId?: string
  /** The step this new step was inspired by */
  inspiredByStepId?: string
}

export interface CreatedStep {
  stepId: string
  journeyId: string
}

interface AddStepModalContextType {
  isModalVisible: boolean
  modalParams: AddStepModalParams
  showModal: (params?: AddStepModalParams) => void
  hideModal: () => void
  /** The modal calls this after a step is saved. */
  notifyStepCreated: (createdStep: CreatedStep) => void
  /** Goes up by one per saved step. Screens reload when it changes. */
  createdStepsCount: number
  /** Null until a step is saved. It stays, so check that `createdStepsCount` went up too. */
  lastCreatedStep: CreatedStep | null
}

const AddStepModalContext = createContext<AddStepModalContextType | undefined>(undefined)

export const useAddStepModal = () => {
  const context = useContext(AddStepModalContext)

  if (!context) {
    throw new Error('useAddStepModal must be used within AddStepModalProvider')
  }

  return context
}

interface AddStepModalProviderProps {
  children: ReactNode
}

export const AddStepModalProvider: React.FC<AddStepModalProviderProps> = ({ children }) => {
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [modalParams, setModalParams] = useState<AddStepModalParams>({})
  const [createdStepsCount, setCreatedStepsCount] = useState(0)
  const [lastCreatedStep, setLastCreatedStep] = useState<CreatedStep | null>(null)

  const showModal = useCallback((params: AddStepModalParams = {}) => {
    setModalParams(params)
    setIsModalVisible(true)
  }, [])

  const hideModal = useCallback(() => setIsModalVisible(false), [])

  const notifyStepCreated = useCallback((createdStep: CreatedStep) => {
    setLastCreatedStep(createdStep)
    setCreatedStepsCount((count) => count + 1)
  }, [])

  const contextValue = useMemo(
    () => ({
      isModalVisible,
      modalParams,
      showModal,
      hideModal,
      notifyStepCreated,
      createdStepsCount,
      lastCreatedStep,
    }),
    [
      isModalVisible,
      modalParams,
      showModal,
      hideModal,
      notifyStepCreated,
      createdStepsCount,
      lastCreatedStep,
    ],
  )

  return <AddStepModalContext.Provider value={contextValue}>{children}</AddStepModalContext.Provider>
}
