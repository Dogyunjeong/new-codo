import { blocking } from './profile/blocking'
import { deleteAccount } from './profile/deleteAccount'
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
  deleteAccount,
} as const
