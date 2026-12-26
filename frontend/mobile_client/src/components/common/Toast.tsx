import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import { ToastMessage, ToastVariant } from './ToastMessage'
import { ToastOverlay } from './ToastOverlay'

export type { ToastVariant } from './ToastMessage'

export interface ToastOptions {
  message: string
  variant?: ToastVariant
}

interface ToastContextValue {
  showToast: (toast: ToastOptions) => void
}

interface VisibleToast {
  id: number
  message: string
  variant: ToastVariant
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

export const useToast = (): ToastContextValue => {
  const toastContext = useContext(ToastContext)

  if (!toastContext) {
    throw new Error('useToast must be used within a ToastProvider')
  }

  return toastContext
}

/** Shows one toast at a time: a new one replaces the toast on screen. */
export const ToastProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [visibleToast, setVisibleToast] = useState<VisibleToast>()

  const showToast = useCallback(({ message, variant = 'info' }: ToastOptions) => {
    // A new id restarts the timer and the announcement, even for the same message.
    setVisibleToast((previousToast) => ({ id: (previousToast?.id ?? 0) + 1, message, variant }))
  }, [])

  const hideToast = useCallback(() => setVisibleToast(undefined), [])

  const toastContext = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={toastContext}>
      {children}
      {visibleToast && (
        <ToastOverlay>
          <ToastMessage
            key={visibleToast.id}
            message={visibleToast.message}
            variant={visibleToast.variant}
            onHidden={hideToast}
          />
        </ToastOverlay>
      )}
    </ToastContext.Provider>
  )
}
