import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { StepChange, useStepChanges } from '../feed/stepChanges'
import { useLoadTracker } from '../loading/useLoadTracker'
import { FollowChange, useOnFollowChange } from './followChangeEvents'
import {
  applyFollowChange,
  FollowLists,
  loadFollowLists,
  removePersonFromFollowLists,
} from './followLists'
import { getRunningFollowChanges } from './saveFollowChange'
import { useOnPersonUnblocked } from './unblockChanges'

type FollowListsStatus = 'loading' | 'ready' | 'error' | 'notFound'

/** The people someone follows and is followed by, and whom of them the signed-in user follows. */
export const useFollowLists = (userId: string) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { user } = useAuth()
  const ownUserId = user?.userId
  const isOwnList = userId === ownUserId

  const [status, setStatus] = useState<FollowListsStatus>('loading')
  const [lists, setLists] = useState<FollowLists | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const loadTracker = useLoadTracker()
  // A load can read the server just before a tap is saved. Its answer is then
  // older than the tap, so the taps that were still being saved when it started,
  // and those made since, are applied on top of it.
  const followChangesNewerThanLoadRef = useRef<FollowChange[]>([])

  useOnFollowChange((followChange) => {
    followChangesNewerThanLoadRef.current.push(followChange)
    setLists(
      (previousLists) =>
        previousLists && {
          ...previousLists,
          followedUserIds: applyFollowChange(previousLists.followedUserIds, followChange),
        },
    )
  })

  /** Runs `onFailed` only when no newer load has started. */
  const load = useCallback(
    async (onFailed: () => void) => {
      const isLatestLoad = loadTracker.startLoad()
      followChangesNewerThanLoadRef.current = getRunningFollowChanges()

      try {
        const loadedLists = await loadFollowLists(userId, ownUserId)

        if (!isLatestLoad()) {
          return
        }

        if (!loadedLists) {
          setLists(null)
          setStatus('notFound')
          return
        }

        setLists({
          ...loadedLists,
          followedUserIds: followChangesNewerThanLoadRef.current.reduce(
            applyFollowChange,
            loadedLists.followedUserIds,
          ),
        })
        setStatus('ready')
      } catch {
        if (isLatestLoad()) {
          onFailed()
        }
      }
    },
    [loadTracker, ownUserId, userId],
  )

  const loadFromStart = useCallback(() => {
    setStatus('loading')
    setLists(null)
    load(() => setStatus('error'))
  }, [load])

  const reloadQuietly = useCallback(
    // It can replace a first load, which has no lists on the screen yet.
    () => load(() => setStatus((shown) => (shown === 'loading' ? 'error' : shown))),
    [load],
  )

  const applyBlock = useCallback(
    (change: StepChange) => {
      if (change.type !== 'authorBlocked') {
        return
      }

      if (change.userId === userId) {
        loadTracker.outdateLoads()
        setLists(null)
        setStatus('notFound')
        return
      }

      setLists(
        (previousLists) =>
          previousLists && removePersonFromFollowLists(previousLists, change.userId),
      )
      // Replaces a load that is running, which could bring the person back.
      reloadQuietly()
    },
    [loadTracker, reloadQuietly, userId],
  )

  useStepChanges(applyBlock)

  useOnPersonUnblocked((unblockedUserId) => {
    if (unblockedUserId === userId) {
      loadFromStart()
      return
    }

    // Only loading again tells whether the person belongs in these lists.
    reloadQuietly()
  })

  const refresh = async () => {
    setIsRefreshing(true)
    await load(() => showToast({ message: t('profile.follow.list.loadError'), variant: 'error' }))
    setIsRefreshing(false)
  }

  useEffect(() => {
    loadFromStart()

    return loadTracker.outdateLoads
  }, [loadFromStart, loadTracker])

  return { status, lists, ownUserId, isOwnList, isRefreshing, refresh, retry: loadFromStart }
}
