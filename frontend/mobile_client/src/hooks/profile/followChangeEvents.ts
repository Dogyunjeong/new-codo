import { createChangeChannel } from '../changes/changeChannel'
import { useOnChange } from '../changes/useOnChange'
import { stepChangeChannel } from '../feed/stepChanges'

export interface FollowChange {
  /** The person the signed-in user follows or unfollows */
  userId: string
  isFollowing: boolean
}

const followChangeChannel = createChangeChannel<FollowChange>()

export const publishFollowChange = (followChange: FollowChange) =>
  followChangeChannel.publish(followChange)

/**
 * Runs `onFollowChange` when a follow button is tapped anywhere in the app, and
 * again with the old value when saving fails. One person can have a button on
 * several open screens, and all of them must show the same. It also runs when a
 * person is blocked, because that ends the follow.
 */
export const useOnFollowChange = (onFollowChange: (followChange: FollowChange) => void) => {
  useOnChange(followChangeChannel, onFollowChange)

  useOnChange(stepChangeChannel, (change) => {
    if (change.type !== 'authorBlocked') {
      return
    }

    onFollowChange({ userId: change.userId, isFollowing: false })
  })
}
