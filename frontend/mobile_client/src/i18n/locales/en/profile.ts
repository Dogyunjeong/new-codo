import { blocking } from './profile/blocking'
import { editProfile } from './profile/editProfile'
import { follow } from './profile/follow'
import { profileView } from './profile/profileView'
import { settings } from './profile/settings'

export const profile = {
  view: profileView,
  follow,
  edit: editProfile,
  settings,
  blocking,
} as const
