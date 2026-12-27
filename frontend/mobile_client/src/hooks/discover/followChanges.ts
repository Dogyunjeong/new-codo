import { useSyncExternalStore } from 'react'

interface FollowChange {
  isFollowed: boolean
  changedAt: number
}

type FollowChanges = Readonly<Record<string, FollowChange>>

let followChanges: FollowChanges = {}
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

const getFollowChanges = () => followChanges

export const recordFollowChange = (userId: string, isFollowed: boolean) => {
  followChanges = { ...followChanges, [userId]: { isFollowed, changedAt: Date.now() } }
  listeners.forEach((listener) => listener())
}

/**
 * The follows changed in Discover and Search, by user id. Both screens stay
 * mounted together, so they share one record. A change counts only until the
 * person is read from the server again, see `followReadAt`.
 */
export const useFollowChanges = (): FollowChanges =>
  useSyncExternalStore(subscribe, getFollowChanges, getFollowChanges)
