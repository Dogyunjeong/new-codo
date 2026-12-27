import { useMemo, useState } from 'react'
import { buildCommentThreads } from './commentThreads'
import type { CommentsState } from './useStepComments'

const THREADS_PER_PAGE = 20

/** All comments arrive at once; long lists are shown a page of threads at a time. */
export const useShownCommentThreads = (commentsState: CommentsState) => {
  const [shownThreadsLimit, setShownThreadsLimit] = useState(THREADS_PER_PAGE)

  const threads = useMemo(() => {
    if (commentsState.status !== 'ready') {
      return []
    }

    return buildCommentThreads(commentsState.comments)
  }, [commentsState])

  return {
    shownThreads: threads.slice(0, shownThreadsLimit),
    hasMoreThreads: threads.length > shownThreadsLimit,
    showMoreThreads: () => setShownThreadsLimit((limit) => limit + THREADS_PER_PAGE),
    showAllThreads: () => setShownThreadsLimit(Infinity),
  }
}
