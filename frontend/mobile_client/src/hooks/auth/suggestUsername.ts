import { ProfileService } from '../../services/ProfileService'

/** A free username of three friendly words, such as `brave_little_comet`. */
export const suggestUsername = (): Promise<string> =>
  ProfileService.getInstance().suggestUsername()
