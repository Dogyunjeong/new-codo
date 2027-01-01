import { createChangeChannel } from '../changes/changeChannel'
import { useOnChange } from '../changes/useOnChange'

/** Carries the id of the person who was unblocked. */
const unblockChannel = createChangeChannel<string>()

export const publishPersonUnblocked = (unblockedUserId: string) =>
  unblockChannel.publish(unblockedUserId)

/**
 * Runs `onPersonUnblocked` after someone was unblocked anywhere in the app, so
 * open screens show that person again. Blocking is the `authorBlocked` change
 * of `useStepChanges`.
 */
export const useOnPersonUnblocked = (onPersonUnblocked: (unblockedUserId: string) => void) =>
  useOnChange(unblockChannel, onPersonUnblocked)
