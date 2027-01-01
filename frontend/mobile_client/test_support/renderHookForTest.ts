type Cleanup = (() => void) | void

interface Cell {
  value?: unknown
  deps?: readonly unknown[]
  cleanup?: Cleanup
}

/** The app has no DOM to render in during tests, so this keeps a hook's state between its runs. */
let cells: Cell[] = []
let nextCellIndex = 0
let waitingEffects: (() => void)[] = []

const useCell = (createCell: () => Cell): Cell => {
  const cellIndex = nextCellIndex
  nextCellIndex += 1
  cells[cellIndex] ??= createCell()

  return cells[cellIndex]
}

const areDepsEqual = (deps?: readonly unknown[], nextDeps?: readonly unknown[]) =>
  deps !== undefined &&
  nextDeps !== undefined &&
  deps.every((dep, index) => Object.is(dep, nextDeps[index]))

const useMemo = <Value>(createValue: () => Value, deps: readonly unknown[]): Value => {
  const cell = useCell(() => ({}))

  if (!areDepsEqual(cell.deps, deps)) {
    cell.value = createValue()
    cell.deps = deps
  }

  return cell.value as Value
}

const useCallback = <Callback>(callback: Callback, deps: readonly unknown[]): Callback => {
  const cell = useCell(() => ({}))

  if (!areDepsEqual(cell.deps, deps)) {
    cell.value = callback
    cell.deps = deps
  }

  return cell.value as Callback
}

const useEffect = (runEffect: () => Cleanup, deps?: readonly unknown[]) => {
  const cell = useCell(() => ({}))

  if (areDepsEqual(cell.deps, deps)) {
    return
  }

  cell.deps = deps
  waitingEffects.push(() => {
    cell.cleanup?.()
    cell.cleanup = runEffect()
  })
}

/** For `vi.mock('react', ...)`, on top of the real module. */
export const fakeReactHooks = {
  useState: <Value>(initialValue: Value | (() => Value)) => {
    const cell = useCell(() => ({
      value: initialValue instanceof Function ? initialValue() : initialValue,
    }))
    const setValue = (nextValue: Value | ((currentValue: Value) => Value)) => {
      cell.value = nextValue instanceof Function ? nextValue(cell.value as Value) : nextValue
    }

    return [cell.value as Value, setValue] as const
  },
  useRef: <Value>(initialValue: Value) =>
    useCell(() => ({ value: { current: initialValue } })).value as { current: Value },
  useMemo,
  useCallback,
  useEffect,
  useSyncExternalStore: <Value>(_subscribe: unknown, getValue: () => Value) => getValue(),
}

/** For `vi.mock('expo-router', ...)`: the page is in front until it is left. */
export const useFakeFocusEffect = (runEffect: () => Cleanup) => useEffect(runEffect, [runEffect])

export const renderHookForTest = <Value>(runHook: () => Value) => {
  cells = []

  return {
    /** Runs the hook again with its latest state, and then its effects. */
    render: (): Value => {
      nextCellIndex = 0
      const value = runHook()
      const effects = waitingEffects
      waitingEffects = []
      effects.forEach((runEffect) => runEffect())

      return value
    },
    leavePage: () => cells.forEach(({ cleanup }) => cleanup?.()),
  }
}

/** A save that ends when the test wants it to. */
export const createHeldPromise = () => {
  let resolve = () => {}
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}
