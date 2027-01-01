import type { StepDetails } from '@base/shared-types'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { useOpenStepLink } from '../../../hooks/feed/useOpenStepLink'
import { ProfileData } from '../../../hooks/profile/useProfileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { useProfileStepReactions } from '../../../hooks/profile/useProfileStepReactions'
import { useStepSharing } from '../../../hooks/profile/useStepSharing'
import { StepRowActions } from './stepRowActions'

/** All that can be done with a step on a profile. `getStepRowActions` leaves out what a row must not offer. */
export const useStepRowActions = (
  profileData: ProfileData,
  onStepMenuPress: (step: StepDetails) => void
): StepRowActions => {
  const { showModal: openAddStep } = useAddStepModal()
  const { openStep, openJourney, openProfile } = useProfileNavigation()
  const { toggleLike, toggleSave } = useProfileStepReactions(profileData)
  const { shareStep } = useStepSharing()
  const openLink = useOpenStepLink()

  return {
    onStepPress: openStep,
    onJourneyPress: openJourney,
    onAuthorPress: openProfile,
    onLinkPress: ({ linkUrl }) => linkUrl && openLink(linkUrl),
    onRelatePress: ({ id }) => openAddStep({ inspiredByStepId: id }),
    onLikePress: toggleLike,
    onSavePress: toggleSave,
    onSharePress: shareStep,
    onMorePress: onStepMenuPress,
  }
}
