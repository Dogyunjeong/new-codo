import { useCallback, useRef, useState } from 'react'
import { loadStepListAlone, ProfileTabId, StepLists } from './profileData'
import { SaveGuard } from './saveGuard'

/** The step lists of a profile and the tab that is open. */
export const useProfileTabs = (userId: string, saveGuard: SaveGuard) => {
  const [stepLists, setStepLists] = useState<StepLists>({})
  const [activeTab, setActiveTab] = useState<ProfileTabId>('mySteps')
  const [failedTab, setFailedTab] = useState<ProfileTabId>()
  // Lets a load read the open tab without being a new function for each tab.
  const activeTabRef = useRef(activeTab)

  const getActiveTab = useCallback(() => activeTabRef.current, [])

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

  return {
    stepLists,
    setStepLists,
    activeTab,
    getActiveTab,
    openTab,
    hasActiveTabFailed: failedTab === activeTab,
    retryLoadingTab: () => loadTab(activeTab),
  }
}
