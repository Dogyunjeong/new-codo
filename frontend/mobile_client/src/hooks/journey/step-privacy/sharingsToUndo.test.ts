import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearSharingsToUndo,
  forgetSharingToUndo,
  getSharingsToUndo,
  isSharingToUndo,
  rememberSharingToUndo,
} from './sharingsToUndo'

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

const sharing1 = { stepId: 'step-1', sharingId: 'first' }
const sharing2 = { stepId: 'step-1', sharingId: 'second' }
const sharing3 = { stepId: 'step-3', sharingId: 'first' }

describe('sharingsToUndo', () => {
  beforeEach(() => {
    storage.values.clear()
    storage.isBroken = false
  })

  it('lists every try of the given person, also two for the same step', async () => {
    storage.values.set('new-step:draft:robin', 'a draft')
    await rememberSharingToUndo('robin', sharing1)
    await rememberSharingToUndo('robin', sharing2)
    await rememberSharingToUndo('sam', sharing3)

    expect(await getSharingsToUndo('robin')).toEqual([sharing1, sharing2])
    expect(await isSharingToUndo('robin', sharing3)).toBe(false)
  })

  it('forgets one try and keeps another one for the same step', async () => {
    await rememberSharingToUndo('robin', sharing1)
    await rememberSharingToUndo('robin', sharing2)

    await forgetSharingToUndo('robin', sharing1)

    expect(await getSharingsToUndo('robin')).toEqual([sharing2])
  })

  it('clears only the tries of the given person', async () => {
    await rememberSharingToUndo('robin', sharing1)
    await rememberSharingToUndo('sam', sharing2)

    await clearSharingsToUndo('robin')

    expect(await getSharingsToUndo('robin')).toEqual([])
    expect(await getSharingsToUndo('sam')).toEqual([sharing2])
  })

  it('reports a try it could not remember, and treats an unreadable one as remembered', async () => {
    storage.isBroken = true

    await expect(rememberSharingToUndo('robin', sharing1)).rejects.toThrow()
    expect(await isSharingToUndo('robin', sharing1)).toBe(true)
    expect(await getSharingsToUndo('robin')).toEqual([])
  })

  it('never fails when forgetting or clearing', async () => {
    storage.isBroken = true

    await expect(forgetSharingToUndo('robin', sharing1)).resolves.toBeUndefined()
    await expect(clearSharingsToUndo('robin')).resolves.toBeUndefined()
  })
})
