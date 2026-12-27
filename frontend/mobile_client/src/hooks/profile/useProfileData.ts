import { useCallback, useRef, useState } from 'react'
import type { StepDetails } from '@base/shared-types'
import {
  loadProfileOverview,
  loadStepList,
  loadStepListAlone,
  ProfileOverview,
  ProfileOwner,
  ProfileTabId,
  StepLists,
} from './profileData'
import { createSaveGuard } from './saveGuard'
import { useProfileReload } from './useProfileReload'

export type ProfileStatus = 'loading' | 'failed' | 'notFound' | 'ready'

const changeAllLists = (
  stepLists: StepLists,
  changeList: (steps: StepDetails[]) => StepDetails[],
): StepLists =>
  Object.fromEntries(
    Object.entries(stepLists).map(([tabId, steps]) => [tabId, changeList(steps)]),
  )

const applyFollowing = (overview: ProfileOverview, isFollowing: boolean): ProfileOverview => {
  if (overview.isFollowing === isFollowing) {
    return overview
  }

  const { profile } = overview
  const followersCount = Math.max(0, profile.followersCount + (isFollowing ? 1 : -1))

  return { ...overview, isFollowing, profile: { ...profile, followersCount } }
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
      setHasLoadFailed(true)
      return false
    }
  }, [isOwnProfile, saveGuard, userId])

  useProfileReload(loadProfile)

  const retryLoadingProfile = () => {
    setHasLoadFailed(false)
    loadProfile()
  }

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

  /** One step can be in several lists, so a change goes to all of them. */
  const changeStep = (stepId: string, change: (step: StepDetails) => StepDetails) =>
    setStepLists((lists) =>
      changeAllLists(lists, (steps) =>
        steps.map((step) => (step.id === stepId ? change(step) : step)),
      ),
    )

  const removeStep = (stepId: string) =>
    setStepLists((lists) =>
      changeAllLists(lists, (steps) => steps.filter((step) => step.id !== stepId)),
    )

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
    removeStep,
    saveGuard,
  }
}

export type ProfileData = ReturnType<typeof useProfileData>
