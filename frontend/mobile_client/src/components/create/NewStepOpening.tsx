import React, { useState } from 'react'
import { Keyboard } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useMediaToolbarAnnouncements } from '../../hooks/create/useMediaToolbarAnnouncements'
import { useNewStepOpening } from '../../hooks/create/useNewStepOpening'
import { useIsKeyboardVisible } from '../../hooks/useIsKeyboardVisible'
import { CreateStepHeader } from './CreateStepHeader'
import { MediaToolbar } from './MediaToolbar'
import { getMediaToolbarPlace } from './mediaToolbarPlace'
import { NewStepFields } from './NewStepFields'
import { NewStepModalFrame } from './NewStepModalFrame'
import { NewStepOverlays } from './NewStepOverlays'
import { STEP_CONTENT_MAX_LENGTH, type NewStepPicker } from './newStepTypes'

interface NewStepOpeningProps {
  userId: string
}

/**
 * One opening of the New Step modal, with everything filled in during it. The
 * state lives outside the <Modal>, so it survives while the modal is hidden for
 * the journey form.
 */
export const NewStepOpening: React.FC<NewStepOpeningProps> = ({ userId }) => {
  const { t } = useTranslation()
  const newStep = useNewStepOpening(userId)
  const { sharing, leaving, shareTexts } = newStep
  const [openPicker, setOpenPicker] = useState<NewStepPicker | null>(null)
  const isKeyboardVisible = useIsKeyboardVisible()
  const [isTextFocused, setIsTextFocused] = useState(false)
  const mediaToolbarPlace = getMediaToolbarPlace({ isKeyboardVisible, isTextFocused })

  useMediaToolbarAnnouncements({
    photoNotice: newStep.photos.notice,
    usedCharacters: newStep.values.content.length,
    maxCharacters: STEP_CONTENT_MAX_LENGTH,
  })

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

  const mediaToolbar = (
    <MediaToolbar
      place={mediaToolbarPlace}
      photos={newStep.photos}
      onAddLink={() => showPicker('link')}
      isDisabled={newStep.isDisabled}
      usedCharacters={newStep.values.content.length}
      maxCharacters={STEP_CONTENT_MAX_LENGTH}
    />
  )

  return (
    <NewStepModalFrame
      title={t('create.screenTitle')}
      isVisible={newStep.isOnScreen}
      onRequestClose={handleRequestClose}
      header={
        <CreateStepHeader
          shareTexts={shareTexts}
          onClose={handleRequestClose}
          onShare={handleShare}
          isShareEnabled={newStep.isShareEnabled}
          isSharing={sharing.isSharing}
          isCloseDisabled={newStep.isCloseDisabled}
        />
      }
      footer={mediaToolbarPlace === 'aboveKeyboard' && mediaToolbar}
      overlays={
        <NewStepOverlays
          newStep={newStep}
          openPicker={openPicker}
          onClosePicker={() => setOpenPicker(null)}
        />
      }
    >
      <NewStepFields
        newStep={newStep}
        mediaToolbar={mediaToolbarPlace === 'belowText' && mediaToolbar}
        onChangeTextFocus={setIsTextFocused}
        onOpenPicker={showPicker}
        onShare={handleShare}
      />
    </NewStepModalFrame>
  )
}
