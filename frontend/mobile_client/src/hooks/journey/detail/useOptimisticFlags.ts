import { useCallback, useRef, useState } from 'react'

interface OptimisticFlag {
  isOn: boolean
  isSaving: boolean
}

type OptimisticFlagsById = ReadonlyMap<string, OptimisticFlag>

export interface OptimisticFlags {
  /** Undefined when the loaded data is up to date. */
  getFlag: (id: string) => boolean | undefined
  isFlagSaving: (id: string) => boolean
  /**
   * False when the change could not be saved; the flag is back to what it was by then.
   * Does nothing while an earlier change of the same flag is still being saved.
   */
  changeFlag: (id: string, isOn: boolean) => Promise<boolean>
  /** Call when a reload starts, and the function it returns once the new data is shown. */
  trackReload: () => () => void
}

/**
 * On/off values that change on screen before the server confirms them. They lie
 * on top of the loaded data until a reload that started after they were saved:
 * an earlier one may still bring the old value.
 */
export const useOptimisticFlags = (
  /** Must be stable. */
  saveFlag: (id: string, isOn: boolean) => Promise<void>,
): OptimisticFlags => {
  const [flagsById, setFlagsById] = useState<OptimisticFlagsById>(new Map())
  // A second tap can come before the next render, so the checks read this copy.
  const latestFlagsRef = useRef<OptimisticFlagsById>(flagsById)

  const replaceFlags = useCallback((nextFlagsById: OptimisticFlagsById) => {
    latestFlagsRef.current = nextFlagsById
    setFlagsById(nextFlagsById)
  }, [])

  const putFlag = useCallback(
    (id: string, flag: OptimisticFlag) =>
      replaceFlags(new Map([...latestFlagsRef.current, [id, flag]])),
    [replaceFlags],
  )

  const removeFlag = useCallback(
    (id: string) =>
      replaceFlags(new Map([...latestFlagsRef.current].filter(([flagId]) => flagId !== id))),
    [replaceFlags],
  )

  const getFlag = useCallback((id: string) => flagsById.get(id)?.isOn, [flagsById])

  const isFlagSaving = useCallback(
    (id: string) => flagsById.get(id)?.isSaving ?? false,
    [flagsById],
  )

  const changeFlag = useCallback(
    async (id: string, isOn: boolean) => {
      const previousFlag = latestFlagsRef.current.get(id)

      if (previousFlag?.isSaving) {
        return true
      }

      putFlag(id, { isOn, isSaving: true })

      try {
        await saveFlag(id, isOn)
        putFlag(id, { isOn, isSaving: false })
        return true
      } catch {
        if (previousFlag) {
          putFlag(id, previousFlag)
          return false
        }

        removeFlag(id)
        return false
      }
    },
    [putFlag, removeFlag, saveFlag],
  )

  const trackReload = useCallback(() => {
    const flagsSavedBeforeReload = new Set(
      [...latestFlagsRef.current.values()].filter((flag) => !flag.isSaving),
    )

    return () =>
      replaceFlags(
        new Map(
          [...latestFlagsRef.current].filter(([, flag]) => !flagsSavedBeforeReload.has(flag)),
        ),
      )
  }, [replaceFlags])

  return { getFlag, isFlagSaving, changeFlag, trackReload }
}
