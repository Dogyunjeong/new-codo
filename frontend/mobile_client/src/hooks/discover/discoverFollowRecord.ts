import { useSyncExternalStore } from 'react'
import { createChangeChannel } from '../changes/changeChannel'

interface RecordedFollow {
  isFollowed: boolean
  changedAt: number
}

type DiscoverFollowRecord = Readonly<Record<string, RecordedFollow>>

let followRecord: DiscoverFollowRecord = {}
const recordChannel = createChangeChannel()

const getFollowRecord = () => followRecord

export const recordDiscoverFollow = (userId: string, isFollowed: boolean) => {
  followRecord = { ...followRecord, [userId]: { isFollowed, changedAt: Date.now() } }
  recordChannel.publish()
}

/**
 * The follows changed in Discover and Search, by user id. Both screens stay
 * mounted together, so they share one record. A change counts only until the
 * person is read from the server again, see `followReadAt`.
 */
export const useDiscoverFollowRecord = (): DiscoverFollowRecord =>
  useSyncExternalStore(recordChannel.subscribe, getFollowRecord, getFollowRecord)
