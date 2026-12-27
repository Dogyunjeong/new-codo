import React, { useState } from 'react'
import { Keyboard } from 'react-native'
import { useNewStepOpening } from '../../hooks/create/useNewStepOpening'
import { CreateStepHeader } from './CreateStepHeader'
import { NewStepFields } from './NewStepFields'
import { NewStepModalFrame } from './NewStepModalFrame'
import { NewStepOverlays } from './NewStepOverlays'
import type { NewStepPicker } from './newStepTypes'
import { ShareErrorNotice } from './ShareErrorNotice'

interface NewStepOpeningProps {
  userId: string
}

/**
 * One opening of the New Step modal, with everything filled in during it. The
 * state lives outside the <Modal>, so it survives while the modal is hidden for
 * the journey form.
 */
export const NewStepOpening: React.FC<NewStepOpeningProps> = ({ userId }) => {
  const newStep = useNewStepOpening(userId)
  const { sharing, leaving, isShareEnabled } = newStep
  const [openPicker, setOpenPicker] = useState<NewStepPicker | null>(null)

  const showPicker = (picker: NewStepPicker) => {
    Keyboard.dismiss()
    setOpenPicker(picker)
  }

  const handleShare = () => {
    Keyboard.dismiss()
    sharing.shareStep()
  }

  const handleRequestClose = () => {
    Keyboard.dismiss()
    leaving.requestClose()
  }

  return (
    <NewStepModalFrame
      isVisible={newStep.isOnScreen}
      onRequestClose={handleRequestClose}
      header={
        <CreateStepHeader
          onClose={handleRequestClose}
          onShare={handleShare}
          isShareEnabled={isShareEnabled}
          isSharing={sharing.isSharing}
          isCloseDisabled={newStep.isCloseDisabled}
        />
      }
      footer={
        sharing.shareFailureReason && (
          <ShareErrorNotice
            reason={sharing.shareFailureReason}
            onRetry={handleShare}
            isRetryDisabled={!isShareEnabled}
            onRemoveInspiration={() => newStep.changeInspiration(null)}
            isRemoveDisabled={newStep.isDisabled}
          />
        )
      }
      overlays={
        <NewStepOverlays
          newStep={newStep}
          openPicker={openPicker}
          onClosePicker={() => setOpenPicker(null)}
        />
      }
    >
      <NewStepFields newStep={newStep} onOpenPicker={showPicker} />
    </NewStepModalFrame>
  )
}
