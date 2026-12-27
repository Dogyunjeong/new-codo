import { useCallback, useEffect, useRef, useState } from 'react'
import type { CategoryFilter } from '../../components/discover/discoverTypes'
import { useAuth } from '../../contexts/AuthContext'
import { DiscoverContent, loadDiscoverContent } from './loadDiscoverContent'

export type DiscoverState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; content: DiscoverContent }

interface DiscoverLoad {
  category: CategoryFilter
  state: DiscoverState
}

type LoadResult = 'loaded' | 'failed' | 'outdated'

interface UseDiscoverContentOptions {
  category: CategoryFilter
  /** Must be stable. Called when a pull to refresh fails. */
  onRefreshFailed: () => void
}

const LOADING: DiscoverState = { status: 'loading' }

export const useDiscoverContent = ({ category, onRefreshFailed }: UseDiscoverContentOptions) => {
  const { user } = useAuth()
  const currentUserId = user?.userId
  const [discoverLoad, setDiscoverLoad] = useState<DiscoverLoad>({ category, state: LOADING })
  const [isRefreshing, setIsRefreshing] = useState(false)
  const latestLoadNumber = useRef(0)

  /** Keeps what is on the screen until the new content is there, also when loading fails. */
  const reload = useCallback(async (): Promise<LoadResult> => {
    // The screens unmount while the person signs out.
    if (!currentUserId) {
      return 'outdated'
    }

    latestLoadNumber.current += 1
    const loadNumber = latestLoadNumber.current

    try {
      const content = await loadDiscoverContent(category, currentUserId)

      if (loadNumber !== latestLoadNumber.current) {
        return 'outdated'
      }

      setDiscoverLoad({ category, state: { status: 'loaded', content } })
      return 'loaded'
    } catch {
      if (loadNumber !== latestLoadNumber.current) {
        return 'outdated'
      }

      setDiscoverLoad((previousLoad) => {
        if (previousLoad.category === category && previousLoad.state.status === 'loaded') {
          return previousLoad
        }

        return { category, state: { status: 'failed' } }
      })
      return 'failed'
    }
  }, [category, currentUserId])

  const loadFromStart = useCallback(() => {
    setDiscoverLoad({ category, state: LOADING })
    void reload()
  }, [category, reload])

  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    const result = await reload()
    setIsRefreshing(false)

    if (result === 'failed') {
      onRefreshFailed()
    }
  }, [onRefreshFailed, reload])

  useEffect(loadFromStart, [loadFromStart])

  return {
    // Right after another pill is chosen, the state still holds the earlier category.
    state: discoverLoad.category === category ? discoverLoad.state : LOADING,
    isRefreshing,
    refresh,
    retry: loadFromStart,
  }
}
