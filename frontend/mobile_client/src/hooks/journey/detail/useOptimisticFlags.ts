import { useCallback, useRef, useState } from 'react'

interface OptimisticFlag {
  isOn: boolean
  isSaving: boolean
}

type OptimisticFlagsById = ReadonlyMap<string, OptimisticFlag>

/** The value that could not be saved; undefined when nothing went wrong. */
type FailedValue = boolean | undefined

export interface OptimisticFlags {
  /** Undefined when the loaded data is up to date. */
  getFlag: (id: string) => boolean | undefined
  isFlagSaving: (id: string) => boolean
  /**
   * Resolves once the change is saved, or with the value that could not be saved;
   * the flag is back to the last saved value by then. A change made while another
   * one is being saved is saved after it.
   */
  changeFlag: (id: string, isOn: boolean) => Promise<FailedValue>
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

  const saveWantedValue = useCallback(
    async (id: string, isOn: boolean, lastSavedFlag?: OptimisticFlag): Promise<FailedValue> => {
      try {
        await saveFlag(id, isOn)
      } catch {
        if (lastSavedFlag) {
          putFlag(id, lastSavedFlag)
          return isOn
        }

        removeFlag(id)
        return isOn
      }

      const savedFlag: OptimisticFlag = { isOn, isSaving: false }
      const isStillWantedOn = latestFlagsRef.current.get(id)?.isOn ?? isOn

      if (isStillWantedOn !== isOn) {
        return saveWantedValue(id, isStillWantedOn, savedFlag)
      }

      putFlag(id, savedFlag)
      return undefined
    },
    [putFlag, removeFlag, saveFlag],
  )

  const changeFlag = useCallback(
    async (id: string, isOn: boolean): Promise<FailedValue> => {
      const previousFlag = latestFlagsRef.current.get(id)
      putFlag(id, { isOn, isSaving: true })

      // The save that is under way sees the new value when it ends, and saves it next.
      if (previousFlag?.isSaving) {
        return undefined
      }

      return saveWantedValue(id, isOn, previousFlag)
    },
    [putFlag, saveWantedValue],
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
