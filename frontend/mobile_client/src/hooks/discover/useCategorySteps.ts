import type { StepDetails } from '@base/shared-types'
import { useMemo, useState } from 'react'
import type { CategoryFilter } from '../../components/discover/discoverTypes'
import { useAuth } from '../../contexts/AuthContext'
import type { DiscoverContent } from './loadDiscoverContent'
import { loadStepsOfOthers } from './loadStepsOfOthers'

export type MoreStepsStatus = 'idle' | 'loading' | 'failed'

interface MoreSteps {
  /** The content these steps continue. They no longer count once it is loaded again. */
  content: DiscoverContent
  steps: StepDetails[]
  nextCursor: string | null
  status: MoreStepsStatus
}

const getFirstMoreSteps = (content: DiscoverContent): MoreSteps => ({
  content,
  steps: [],
  nextCursor: content.nextStepsCursor,
  status: 'idle',
})

/** The steps of the loaded content, followed by the pages loaded after it. */
export const useCategorySteps = (category: CategoryFilter, content: DiscoverContent) => {
  const { user } = useAuth()
  const currentUserId = user?.userId
  const [latestMoreSteps, setLatestMoreSteps] = useState(() => getFirstMoreSteps(content))
  const moreSteps =
    latestMoreSteps.content === content ? latestMoreSteps : getFirstMoreSteps(content)
  const { nextCursor, status } = moreSteps

  /** Ignores an answer that arrives after the content was loaded again. */
  const saveAnswer = (answer: MoreSteps) =>
    setLatestMoreSteps((previousMoreSteps) => {
      if (previousMoreSteps.content !== content) {
        return previousMoreSteps
      }

      return answer
    })

  const loadNextPage = async () => {
    // Popular steps, shown for all categories, are a single page.
    if (category === 'all' || !currentUserId || !nextCursor || status === 'loading') {
      return
    }

    setLatestMoreSteps({ ...moreSteps, status: 'loading' })

    try {
      const nextPage = await loadStepsOfOthers(category, currentUserId, nextCursor)

      saveAnswer({
        content,
        steps: [...moreSteps.steps, ...nextPage.steps],
        nextCursor: nextPage.nextCursor,
        status: 'idle',
      })
    } catch {
      saveAnswer({ ...moreSteps, status: 'failed' })
    }
  }

  const loadMoreAtListEnd = () => {
    // After a failure the person decides when to try again.
    if (status !== 'failed') {
      void loadNextPage()
    }
  }

  const steps = useMemo(
    () => [...content.steps, ...moreSteps.steps],
    [content.steps, moreSteps.steps],
  )

  return { steps, moreStepsStatus: status, loadMoreAtListEnd, retryLoadingMore: loadNextPage }
}
