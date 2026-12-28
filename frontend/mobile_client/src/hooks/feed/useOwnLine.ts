import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useLoadTracker } from '../loading/useLoadTracker'
import { loadCurrentOwnLine } from './loadCurrentOwnLine'
import { applyChangeToOwnLine, isOwnLastStepDeleted, OwnLineState } from './ownLineState'
import { createStepChangeRecord } from './stepChangeRecord'
import { StepChange, useStepChanges } from './stepChanges'
import { useScreenReturn } from './useScreenReturn'

interface OwnLineOnHome {
  ownLine: OwnLineState
  /** Starts over with the skeleton, after a load failed. */
  reloadOwnLine: () => void
  /** Keeps what is on screen until the new answer is there, also when the load fails. */
  refreshOwnLine: () => void
}

/** The reader's own last step. It loads apart from the feed, so it stays when the feed fails. */
export const useOwnLine = (): OwnLineOnHome => {
  const currentUserId = useAuth().user?.userId
  const [ownLine, setOwnLine] = useState<OwnLineState>({ type: 'loading' })
  const loadTracker = useLoadTracker()
  const [stepChangeRecord] = useState(createStepChangeRecord)

  const refreshOwnLine = useCallback(async () => {
    if (!currentUserId) {
      return
    }

    const isLatestLoad = loadTracker.startLoad()

    try {
      const loadedLine = await loadCurrentOwnLine(currentUserId, stepChangeRecord)

      if (isLatestLoad()) {
        setOwnLine(loadedLine)
      }
    } catch {
      if (isLatestLoad()) {
        setOwnLine((currentLine) =>
          currentLine.type === 'loading' ? { type: 'failed' } : currentLine,
        )
      }
    }
  }, [currentUserId, loadTracker, stepChangeRecord])

  const reloadOwnLine = useCallback(() => {
    setOwnLine({ type: 'loading' })
    refreshOwnLine()
  }, [refreshOwnLine])

  useEffect(() => reloadOwnLine(), [reloadOwnLine])

  // A journey can be started, renamed or deleted on another screen.
  useScreenReturn(refreshOwnLine)

  const handleStepChange = useCallback(
    (change: StepChange) => {
      stepChangeRecord.addChange(change)
      setOwnLine((currentLine) => applyChangeToOwnLine(currentLine, change))

      if (isOwnLastStepDeleted(ownLine, change)) {
        refreshOwnLine()
      }
    },
    [ownLine, refreshOwnLine, stepChangeRecord],
  )

  useStepChanges(handleStepChange)

  return { ownLine, reloadOwnLine, refreshOwnLine }
}
