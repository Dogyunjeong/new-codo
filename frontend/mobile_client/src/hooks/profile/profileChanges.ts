import { createChangeChannel } from '../changes/changeChannel'
import { useOnChange } from '../changes/useOnChange'

const profileChangeChannel = createChangeChannel()

/** Call after a profile, a follow or a journey was saved, so open profile screens reload. */
export const notifyProfileChanged = () => profileChangeChannel.publish()

/** Runs `onProfileChanged` after each saved change, for as long as the screen is mounted. */
export const useOnProfileChanged = (onProfileChanged: () => void) =>
  useOnChange(profileChangeChannel, onProfileChanged)
