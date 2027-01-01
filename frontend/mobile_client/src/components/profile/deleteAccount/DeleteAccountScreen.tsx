import React from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { DeleteAccountContent } from './DeleteAccountContent'

/** Also the only screen of an account whose deletion began earlier and did not finish. */
export const DeleteAccountScreen: React.FC = () => {
  const { firebaseUser } = useAuth()

  // Signed out: the root navigator is about to show the login screen.
  if (!firebaseUser) {
    return null
  }

  // Another tab can switch the account. The next person must not get this one's dialog or password.
  return <DeleteAccountContent key={firebaseUser.uid} firebaseUser={firebaseUser} />
}
