import { ProfileService } from '../../services/ProfileService'
import { FollowChange, publishFollowChange } from './followChanges'
import { notifyProfileChanged } from './profileChanges'
import { getSignedInUserId } from './signedInUserId'

interface RunningFollowSave {
  /** Whose follow this is. After switching accounts it is not the signed-in user's. */
  followerUserId: string | null
  /** What the person tapped last */
  wantedIsFollowing: boolean
  /** What the server holds, as far as the app knows */
  savedIsFollowing: boolean
  hasSavedAnything: boolean
}

const runningFollowSaves = new Map<string, RunningFollowSave>()

const isOfSignedInUser = ({ followerUserId }: RunningFollowSave): boolean =>
  followerUserId === getSignedInUserId()

/** The taps that are not saved yet. What the server says about these people is older. */
export const getRunningFollowChanges = (): FollowChange[] =>
  [...runningFollowSaves]
    .filter(([, followSave]) => isOfSignedInUser(followSave))
    .map(([userId, { wantedIsFollowing }]) => ({ userId, isFollowing: wantedIsFollowing }))

const sendFollowChange = ({ userId, isFollowing }: FollowChange): Promise<void> => {
  const profileService = ProfileService.getInstance()

  if (isFollowing) {
    return profileService.followUser(userId)
  }

  return profileService.unfollowUser(userId)
}

/**
 * Sends one request at a time, until the last tap was tried. When that one is
 * refused, `wantedIsFollowing` and `savedIsFollowing` stay different.
 */
const sendUntilLastTapIsTried = async (
  userId: string,
  followSave: RunningFollowSave,
): Promise<void> => {
  const isFollowing = followSave.wantedIsFollowing

  try {
    await sendFollowChange({ userId, isFollowing })
    followSave.savedIsFollowing = isFollowing
    followSave.hasSavedAnything = true
  } catch {
    // `savedIsFollowing` keeps the old value, which tells the caller it failed.
  }

  if (followSave.wantedIsFollowing !== isFollowing && isOfSignedInUser(followSave)) {
    await sendUntilLastTapIsTried(userId, followSave)
  }
}

/**
 * Shows the change at once on every screen, then saves it. When saving fails it
 * shows the saved value again and resolves to the change that was refused.
 *
 * A tap during a running save is saved by that run, so requests can't overtake
 * each other. Such a tap resolves right away: the run reports for all of them.
 */
export const saveFollowChange = async (followChange: FollowChange): Promise<FollowChange | null> => {
  const { userId, isFollowing } = followChange
  const runningFollowSave = runningFollowSaves.get(userId)

  if (runningFollowSave && isOfSignedInUser(runningFollowSave)) {
    runningFollowSave.wantedIsFollowing = isFollowing
    publishFollowChange(followChange)
    return null
  }

  const followSave: RunningFollowSave = {
    followerUserId: getSignedInUserId(),
    wantedIsFollowing: isFollowing,
    savedIsFollowing: !isFollowing,
    hasSavedAnything: false,
  }
  runningFollowSaves.set(userId, followSave)
  publishFollowChange(followChange)

  await sendUntilLastTapIsTried(userId, followSave)

  if (runningFollowSaves.get(userId) === followSave) {
    runningFollowSaves.delete(userId)
  }

  // Someone else signed in meanwhile, whose screens this says nothing about.
  if (!isOfSignedInUser(followSave)) {
    return null
  }

  const { wantedIsFollowing, savedIsFollowing, hasSavedAnything } = followSave

  if (wantedIsFollowing !== savedIsFollowing) {
    publishFollowChange({ userId, isFollowing: savedIsFollowing })
  }

  if (hasSavedAnything) {
    notifyProfileChanged()
  }

  if (wantedIsFollowing !== savedIsFollowing) {
    return { userId, isFollowing: wantedIsFollowing }
  }

  return null
}
