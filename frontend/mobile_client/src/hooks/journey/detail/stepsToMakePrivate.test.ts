import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearStepsToMakePrivate,
  forgetStepToMakePrivate,
  getStepIdsToMakePrivate,
  isStepToMakePrivate,
  rememberStepToMakePrivate,
} from './stepsToMakePrivate'

const storage = vi.hoisted(() => ({ values: new Map<string, string>(), isBroken: false }))

vi.mock('@react-native-async-storage/async-storage', () => {
  const failWhenBroken = () => {
    if (storage.isBroken) {
      throw new Error('storage is broken')
    }
  }

  return {
    default: {
      getItem: async (key: string) => {
        failWhenBroken()
        return storage.values.get(key) ?? null
      },
      setItem: async (key: string, value: string) => {
        failWhenBroken()
        storage.values.set(key, value)
      },
      removeItem: async (key: string) => {
        failWhenBroken()
        storage.values.delete(key)
      },
      getAllKeys: async () => {
        failWhenBroken()
        return [...storage.values.keys()]
      },
    },
  }
})

describe('stepsToMakePrivate', () => {
  beforeEach(() => {
    storage.values.clear()
    storage.isBroken = false
  })

  it('lists only the steps of the given person', async () => {
    storage.values.set('new-step:draft:robin', 'a draft')
    await rememberStepToMakePrivate('robin', 'step-1')
    await rememberStepToMakePrivate('robin', 'step-2')
    await rememberStepToMakePrivate('sam', 'step-3')

    expect(await getStepIdsToMakePrivate('robin')).toEqual(['step-1', 'step-2'])
    expect(await isStepToMakePrivate('robin', 'step-3')).toBe(false)
  })

  it('forgets one step and keeps the others', async () => {
    await rememberStepToMakePrivate('robin', 'step-1')
    await rememberStepToMakePrivate('robin', 'step-2')

    await forgetStepToMakePrivate('robin', 'step-1')

    expect(await getStepIdsToMakePrivate('robin')).toEqual(['step-2'])
  })

  it('clears only the steps of the given person', async () => {
    await rememberStepToMakePrivate('robin', 'step-1')
    await rememberStepToMakePrivate('sam', 'step-2')

    await clearStepsToMakePrivate('robin')

    expect(await getStepIdsToMakePrivate('robin')).toEqual([])
    expect(await getStepIdsToMakePrivate('sam')).toEqual(['step-2'])
  })

  it('reports a step it could not remember, and treats an unreadable one as remembered', async () => {
    storage.isBroken = true

    await expect(rememberStepToMakePrivate('robin', 'step-1')).rejects.toThrow()
    expect(await isStepToMakePrivate('robin', 'step-1')).toBe(true)
    expect(await getStepIdsToMakePrivate('robin')).toEqual([])
  })

  it('never fails when forgetting or clearing', async () => {
    storage.isBroken = true

    await expect(forgetStepToMakePrivate('robin', 'step-1')).resolves.toBeUndefined()
    await expect(clearStepsToMakePrivate('robin')).resolves.toBeUndefined()
  })
})
