import { useCallback, useEffect, useState } from 'react'

const RESEND_COOLDOWN_MS = 30_000

/** Keeps Resend Link off for 30 seconds after each sent link. */
export const useResendCooldown = () => {
  // A new object restarts the timer.
  const [lastSend, setLastSend] = useState<object>()

  useEffect(() => {
    if (!lastSend) {
      return
    }

    const timer = setTimeout(() => setLastSend(undefined), RESEND_COOLDOWN_MS)

    return () => clearTimeout(timer)
  }, [lastSend])

  const startCooldown = useCallback(() => setLastSend({}), [])

  return { isCoolingDown: lastSend !== undefined, startCooldown }
}
