import React, { useState } from 'react'
import { Keyboard } from 'react-native'
import { useNewStepOpening } from '../../hooks/create/useNewStepOpening'
import { CreateStepHeader } from './CreateStepHeader'
import { NewStepFields } from './NewStepFields'
import { NewStepFooter } from './NewStepFooter'
import { NewStepModalFrame } from './NewStepModalFrame'
import { NewStepOverlays } from './NewStepOverlays'
import type { NewStepPicker } from './newStepTypes'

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
  const { sharing, leaving, stepTexts } = newStep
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
      title={stepTexts.screenTitle}
      isVisible={newStep.isOnScreen}
      onRequestClose={handleRequestClose}
      header={
        <CreateStepHeader
          stepTexts={stepTexts}
          onClose={handleRequestClose}
          onShare={handleShare}
          isShareEnabled={newStep.isShareEnabled}
          isSharing={sharing.isSharing}
          isCloseDisabled={newStep.isCloseDisabled}
        />
      }
      footer={<NewStepFooter newStep={newStep} onAddLink={() => showPicker('link')} />}
      overlays={
        <NewStepOverlays
          newStep={newStep}
          openPicker={openPicker}
          onClosePicker={() => setOpenPicker(null)}
        />
      }
    >
      <NewStepFields newStep={newStep} onOpenPicker={showPicker} onShare={handleShare} />
    </NewStepModalFrame>
  )
}
