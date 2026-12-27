import React, { createContext, PropsWithChildren, useContext, useMemo, useState } from 'react'

interface AuthEmailContextValue {
  email: string
  setEmail: (email: string) => void
}

const AuthEmailContext = createContext<AuthEmailContextValue | undefined>(undefined)

/**
 * Login, sign-up and forgot password show the same typed email. It lives here
 * and not in the route, because a route parameter ends up in the web address.
 */
export const AuthEmailProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [email, setEmail] = useState('')
  const authEmail = useMemo(() => ({ email, setEmail }), [email])

  return <AuthEmailContext.Provider value={authEmail}>{children}</AuthEmailContext.Provider>
}

export const useAuthEmail = (): AuthEmailContextValue => {
  const authEmail = useContext(AuthEmailContext)

  if (!authEmail) {
    throw new Error('useAuthEmail must be used within an AuthEmailProvider')
  }

  return authEmail
}
