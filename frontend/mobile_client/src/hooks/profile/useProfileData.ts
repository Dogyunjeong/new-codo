import { useCallback, useRef, useState } from 'react'
import type { StepDetails } from '@base/shared-types'
import { StepChange, useStepChanges } from '../feed/stepChanges'
import {
  loadProfileOverview,
  loadStepList,
  loadStepListAlone,
  ProfileOverview,
  ProfileOwner,
  ProfileTabId,
  StepLists,
  toBlockedOverview,
} from './profileData'
import { changeStepInLists, removePersonFromLists, removeStepFromLists } from './profileStepLists'
import { createSaveGuard } from './saveGuard'
import { useOnPersonUnblocked } from './unblockChanges'
import { useProfileReload } from './useProfileReload'

export type ProfileStatus = 'loading' | 'failed' | 'notFound' | 'ready'

const applyFollowing = (overview: ProfileOverview, isFollowing: boolean): ProfileOverview => {
  if (overview.isFollowing === isFollowing) {
    return overview
  }

  const { profile } = overview
  const followersCount = Math.max(0, profile.followersCount + (isFollowing ? 1 : -1))

  return { ...overview, isFollowing, profile: { ...profile, followersCount } }
}

const applyBlock = (
  overview: ProfileOverview | null | undefined,
  blockedUserId: string,
): ProfileOverview | null | undefined => {
  if (overview?.profile.userId !== blockedUserId) {
    return overview
  }

  return toBlockedOverview(overview.profile)
}

const getProfileStatus = (
  overview: ProfileOverview | null | undefined,
  hasLoadFailed: boolean,
): ProfileStatus => {
  if (overview) {
    return 'ready'
  }

  if (overview === null) {
    return 'notFound'
  }

  if (hasLoadFailed) {
    return 'failed'
  }

  return 'loading'
}

/**
 * Everything a profile shows. A reload that fails keeps what is on the screen.
 * The user must stay the same: give the component a `key` with the user's id.
 */
export const useProfileData = ({ userId, isOwnProfile }: ProfileOwner) => {
  const [overview, setOverview] = useState<ProfileOverview | null>()
  const [stepLists, setStepLists] = useState<StepLists>({})
  const [activeTab, setActiveTab] = useState<ProfileTabId>('mySteps')
  const [hasLoadFailed, setHasLoadFailed] = useState(false)
  const [failedTab, setFailedTab] = useState<ProfileTabId>()
  const [saveGuard] = useState(createSaveGuard)
  const activeTabRef = useRef(activeTab)
  const latestLoadNumberRef = useRef(0)

  /** Resolves to false when loading failed. */
  const loadProfile = useCallback(async (): Promise<boolean> => {
    latestLoadNumberRef.current += 1
    const loadNumber = latestLoadNumberRef.current
    const openTab = activeTabRef.current
    const tabIds: ProfileTabId[] = openTab === 'mySteps' ? ['mySteps'] : ['mySteps', openTab]

    try {
      const [loadedOverview, ...loadedLists] = await saveGuard.loadAfterSaves(() =>
        Promise.all([
          loadProfileOverview({ userId, isOwnProfile }),
          ...tabIds.map((tabId) => loadStepList(tabId, userId)),
        ]),
      )

      // A later load has newer data, even when it answers first.
      if (loadNumber !== latestLoadNumberRef.current) {
        return true
      }

      setOverview(loadedOverview)
      setStepLists((lists) => ({
        ...lists,
        ...Object.fromEntries(tabIds.map((tabId, index) => [tabId, loadedLists[index]])),
      }))
      return true
    } catch {
      if (loadNumber !== latestLoadNumberRef.current) {
        return true
      }

      setHasLoadFailed(true)
      return false
    }
  }, [isOwnProfile, saveGuard, userId])

  useProfileReload(loadProfile)

  const applyStepChange = useCallback(
    (change: StepChange) => {
      switch (change.type) {
        case 'updated':
          setStepLists((lists) => changeStepInLists(lists, change.stepId, change.applyChange))
          return
        case 'deleted':
          setStepLists((lists) => removeStepFromLists(lists, change.stepId))
          saveGuard.restartRunningLoads()
          // The journey card holds a step count and maybe the step's photo.
          loadProfile()
          return
        case 'authorBlocked':
          setOverview((shown) => applyBlock(shown, change.userId))
          setStepLists((lists) => removePersonFromLists(lists, change))
          // A tab that is loading could bring the person's steps back.
          saveGuard.restartRunningLoads()
          // The follows that ended change the counts.
          loadProfile()
          return
      }
    },
    [loadProfile, saveGuard],
  )

  useStepChanges(applyStepChange)

  const retryLoadingProfile = () => {
    setHasLoadFailed(false)
    loadProfile()
  }

  useOnPersonUnblocked((unblockedUserId) => {
    if (unblockedUserId !== userId) {
      return
    }

    // Without this a failed load would leave the person looking blocked.
    setOverview(undefined)
    retryLoadingProfile()
  })

  const loadTab = async (tabId: ProfileTabId) => {
    setFailedTab(undefined)

    try {
      const steps = await saveGuard.loadAfterSaves(() => loadStepListAlone(tabId, userId))
      setStepLists((lists) => ({ ...lists, [tabId]: steps }))
    } catch {
      setFailedTab(tabId)
    }
  }

  const openTab = (tabId: ProfileTabId) => {
    activeTabRef.current = tabId
    setActiveTab(tabId)

    // My Steps came with the profile. The others also change through the bookmark.
    if (tabId !== 'mySteps') {
      loadTab(tabId)
    }
  }

  const showFollowing = (isFollowing: boolean) =>
    setOverview((shown) => shown && applyFollowing(shown, isFollowing))

  const changeStep = (stepId: string, change: (step: StepDetails) => StepDetails) =>
    setStepLists((lists) => changeStepInLists(lists, stepId, change))

  return {
    status: getProfileStatus(overview, hasLoadFailed),
    overview,
    stepLists,
    activeTab,
    openTab,
    hasActiveTabFailed: failedTab === activeTab,
    retryLoadingTab: () => loadTab(activeTab),
    loadProfile,
    retryLoadingProfile,
    showFollowing,
    changeStep,
    saveGuard,
  }
}

export type ProfileData = ReturnType<typeof useProfileData>
