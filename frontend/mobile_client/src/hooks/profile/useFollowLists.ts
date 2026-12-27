import { UserSummary } from '@base/shared-types'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common'
import { useAuth } from '../../contexts/AuthContext'
import { ProfileService } from '../../services/ProfileService'
import { StepChange, useStepChanges } from '../feed/stepChanges'
import { FollowChange, useOnFollowChange } from './followChanges'
import { getRunningFollowChanges } from './saveFollowChange'
import { useOnPersonUnblocked } from './unblockChanges'

type FollowListsStatus = 'loading' | 'ready' | 'error' | 'notFound'

interface LoadedFollowLists {
  username: string
  following: UserSummary[]
  followers: UserSummary[]
  /** Everyone the signed-in user follows, whoever's lists these are */
  followedUserIds: ReadonlySet<string>
}

const getUserIds = (people: UserSummary[]) => people.map((person) => person.userId)

const loadIsHiddenByBlock = async (
  userId: string,
  ownUserId: string | undefined,
): Promise<boolean> => {
  if (userId === ownUserId) {
    return false
  }

  const { isBlockedByMe, isBlockingMe } = await ProfileService.getInstance().getRelationship(userId)
  return isBlockedByMe || isBlockingMe
}

/**
 * Null when the person whose lists these are does not exist. Also null across a
 * block, because someone who was blocked must not be able to tell.
 */
const loadFollowLists = async (
  userId: string,
  ownUserId: string | undefined,
): Promise<LoadedFollowLists | null> => {
  const profileService = ProfileService.getInstance()
  const followingRequest = profileService.getFollowing(userId)
  const ownFollowingRequest =
    ownUserId && ownUserId !== userId ? profileService.getFollowing(ownUserId) : followingRequest

  const [profile, following, followers, ownFollowing, isHiddenByBlock] = await Promise.all([
    profileService.getProfile(userId),
    followingRequest,
    profileService.getFollowers(userId),
    ownFollowingRequest,
    loadIsHiddenByBlock(userId, ownUserId),
  ])

  if (!profile || isHiddenByBlock) {
    return null
  }

  return {
    username: profile.username,
    following,
    followers,
    followedUserIds: new Set(getUserIds(ownFollowing)),
  }
}

const applyFollowChange = (
  followedUserIds: ReadonlySet<string>,
  { userId, isFollowing }: FollowChange,
): ReadonlySet<string> => {
  const changedUserIds = new Set(followedUserIds)

  if (isFollowing) {
    return changedUserIds.add(userId)
  }

  changedUserIds.delete(userId)
  return changedUserIds
}

const removePerson = (lists: LoadedFollowLists, personUserId: string): LoadedFollowLists => ({
  ...lists,
  following: lists.following.filter((person) => person.userId !== personUserId),
  followers: lists.followers.filter((person) => person.userId !== personUserId),
})

/** The people someone follows and is followed by, and whom of them the signed-in user follows. */
export const useFollowLists = (userId: string) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { user } = useAuth()
  const ownUserId = user?.userId
  const isOwnList = userId === ownUserId

  const [status, setStatus] = useState<FollowListsStatus>('loading')
  const [lists, setLists] = useState<LoadedFollowLists | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const latestLoadNumberRef = useRef(0)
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
      latestLoadNumberRef.current += 1
      const loadNumber = latestLoadNumberRef.current
      followChangesNewerThanLoadRef.current = getRunningFollowChanges()

      try {
        const loadedLists = await loadFollowLists(userId, ownUserId)

        if (loadNumber !== latestLoadNumberRef.current) {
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
        if (loadNumber === latestLoadNumberRef.current) {
          onFailed()
        }
      }
    },
    [ownUserId, userId],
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
        latestLoadNumberRef.current += 1
        setLists(null)
        setStatus('notFound')
        return
      }

      setLists((previousLists) => previousLists && removePerson(previousLists, change.userId))
      // Replaces a load that is running, which could bring the person back.
      reloadQuietly()
    },
    [reloadQuietly, userId],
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

    return () => {
      // An answer that arrives after leaving is ignored.
      latestLoadNumberRef.current += 1
    }
  }, [loadFromStart])

  return { status, lists, ownUserId, isOwnList, isRefreshing, refresh, retry: loadFromStart }
}
