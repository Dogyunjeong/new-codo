import type { UserSummary } from '@base/shared-types'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { getPersonName } from '../../components/people/personNames'
import { SafetyService } from '../../services/SafetyService'
import { createSaveGuard } from './saveGuard'
import { useUnblockPerson } from './useUnblockPerson'

/** The people the signed-in user blocked. `blockedPeople` is missing until they are loaded. */
export const useBlockedPeople = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const unblockPerson = useUnblockPerson()
  const [loadedPeople, setLoadedPeople] = useState<UserSummary[]>()
  const [hasLoadFailed, setHasLoadFailed] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  // Hiding rows instead of removing them brings a row back in its old place.
  const [unblockedUserIds, setUnblockedUserIds] = useState<ReadonlySet<string>>(new Set())
  const [saveGuard] = useState(createSaveGuard)

  /** Resolves to false when loading failed. */
  const load = useCallback(async (): Promise<boolean> => {
    try {
      const people = await saveGuard.loadAfterSaves(() =>
        SafetyService.getInstance().getBlockedUsers(),
      )
      setLoadedPeople(people)
      return true
    } catch {
      return false
    }
  }, [saveGuard])

  const loadFromStart = useCallback(async () => {
    setHasLoadFailed(false)
    const isLoaded = await load()
    setHasLoadFailed(!isLoaded)
  }, [load])

  useEffect(() => {
    loadFromStart()
  }, [loadFromStart])

  const refresh = async () => {
    setIsRefreshing(true)
    const isLoaded = await load()
    setIsRefreshing(false)

    if (!isLoaded) {
      showToast({ message: t('profile.blocking.loadError'), variant: 'error' })
    }
  }

  const showAsBlocked = ({ userId }: UserSummary) =>
    setUnblockedUserIds(
      (userIds) => new Set([...userIds].filter((unblockedUserId) => unblockedUserId !== userId)),
    )

  /** The row goes at once, and comes back when saving fails. */
  const unblock = async (person: UserSummary) => {
    setUnblockedUserIds((userIds) => new Set([...userIds, person.userId]))

    const unblocking = unblockPerson(person)
    saveGuard.trackSave(unblocking)
    const isUnblocked = await unblocking

    if (!isUnblocked) {
      showAsBlocked(person)
      return
    }

    showToast({
      message: t('profile.blocking.toasts.unblocked', { name: getPersonName(person) }),
      variant: 'success',
    })
  }

  return {
    blockedPeople: loadedPeople?.filter(({ userId }) => !unblockedUserIds.has(userId)),
    hasLoadFailed,
    retry: loadFromStart,
    isRefreshing,
    refresh,
    unblock,
  }
}
