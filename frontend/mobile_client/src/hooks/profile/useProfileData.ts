import { useCallback, useState } from 'react'
import type { StepDetails } from '@base/shared-types'
import { StepChange, useStepChanges } from '../feed/stepChanges'
import { useLoadTracker } from '../loading/useLoadTracker'
import {
  loadProfileOverview,
  loadStepList,
  ProfileOverview,
  ProfileOwner,
  ProfileTabId,
} from './profileData'
import { withFollowing, withPersonBlocked } from './profileOverviewChanges'
import { changeStepInLists, removePersonFromLists, removeStepFromLists } from './profileStepLists'
import { createSaveGuard } from './saveGuard'
import { useOnPersonUnblocked } from './unblockChanges'
import { useProfileReload } from './useProfileReload'
import { useProfileTabs } from './useProfileTabs'

export type ProfileStatus = 'loading' | 'failed' | 'notFound' | 'ready'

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
  const [hasLoadFailed, setHasLoadFailed] = useState(false)
  const [saveGuard] = useState(createSaveGuard)
  const loadTracker = useLoadTracker()
  const {
    stepLists,
    setStepLists,
    activeTab,
    getActiveTab,
    openTab,
    hasActiveTabFailed,
    retryLoadingTab,
  } = useProfileTabs(userId, saveGuard)

  /** Resolves to false when loading failed. */
  const loadProfile = useCallback(async (): Promise<boolean> => {
    const isLatestLoad = loadTracker.startLoad()
    const shownTab = getActiveTab()
    const tabIds: ProfileTabId[] = shownTab === 'mySteps' ? ['mySteps'] : ['mySteps', shownTab]

    try {
      const [loadedOverview, ...loadedLists] = await saveGuard.loadAfterSaves(() =>
        Promise.all([
          loadProfileOverview({ userId, isOwnProfile }),
          ...tabIds.map((tabId) => loadStepList(tabId, userId)),
        ]),
      )

      // A later load has newer data, even when it answers first.
      if (!isLatestLoad()) {
        return true
      }

      setOverview(loadedOverview)
      setStepLists((lists) => ({
        ...lists,
        ...Object.fromEntries(tabIds.map((tabId, index) => [tabId, loadedLists[index]])),
      }))
      return true
    } catch {
      if (!isLatestLoad()) {
        return true
      }

      setHasLoadFailed(true)
      return false
    }
  }, [getActiveTab, isOwnProfile, loadTracker, saveGuard, setStepLists, userId])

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
          setOverview((shown) => withPersonBlocked(shown, change.userId))
          setStepLists((lists) => removePersonFromLists(lists, change))
          // A tab that is loading could bring the person's steps back.
          saveGuard.restartRunningLoads()
          // The follows that ended change the counts.
          loadProfile()
          return
      }
    },
    [loadProfile, saveGuard, setStepLists],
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

  const showFollowing = (isFollowing: boolean) =>
    setOverview((shown) => shown && withFollowing(shown, isFollowing))

  const changeStep = (stepId: string, change: (step: StepDetails) => StepDetails) =>
    setStepLists((lists) => changeStepInLists(lists, stepId, change))

  return {
    status: getProfileStatus(overview, hasLoadFailed),
    overview,
    stepLists,
    activeTab,
    openTab,
    hasActiveTabFailed,
    retryLoadingTab,
    loadProfile,
    retryLoadingProfile,
    showFollowing,
    changeStep,
    saveGuard,
  }
}

export type ProfileData = ReturnType<typeof useProfileData>
