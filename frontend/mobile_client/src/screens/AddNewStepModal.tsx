import React, { useEffect, useState } from 'react'
import { NewStepOpening } from '../components/create/NewStepOpening'
import { useAddStepModal } from '../contexts/AddStepModalContext'
import { useAuth } from '../contexts/AuthContext'

interface OpeningCount {
  wasVisible: boolean
  openingNumber: number
}

/** Goes up by one each time the modal opens. */
const useOpeningNumber = (isModalVisible: boolean): number => {
  const [count, setCount] = useState<OpeningCount>({ wasVisible: false, openingNumber: 0 })

  // Set during the render, so the previous opening's text is never on screen.
  if (count.wasVisible !== isModalVisible) {
    setCount({
      wasVisible: isModalVisible,
      openingNumber: isModalVisible ? count.openingNumber + 1 : count.openingNumber,
    })
  }

  return count.openingNumber
}

interface UserNewStepModalProps {
  userId: string
}

const UserNewStepModal: React.FC<UserNewStepModalProps> = ({ userId }) => {
  const { isModalVisible, hideModal } = useAddStepModal()
  const openingNumber = useOpeningNumber(isModalVisible)

  // The context outlives a sign-out. Without this the modal would open by itself
  // for the next person who signs in.
  useEffect(() => hideModal, [hideModal])

  if (openingNumber === 0) {
    return null
  }

  return <NewStepOpening key={openingNumber} userId={userId} />
}

/**
 * Opened from any screen with `showModal()` from `useAddStepModal()`. It stays
 * mounted for the whole session, so the keys below give every person and every
 * opening a fresh form.
 */
export const AddNewStepModal: React.FC = () => {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  return <UserNewStepModal key={user.userId} userId={user.userId} />
}
