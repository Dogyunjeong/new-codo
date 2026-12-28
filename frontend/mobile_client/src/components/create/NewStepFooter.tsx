import React from 'react'
import { StyleSheet, View } from 'react-native'
import { MediaToolbar } from './MediaToolbar'
import { STEP_CONTENT_MAX_LENGTH } from './newStepTypes'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'

interface NewStepFooterProps {
  newStep: NewStepOpeningController
  onAddLink: () => void
}

/** The toolbar that stays above the keyboard while the step is written. */
export const NewStepFooter: React.FC<NewStepFooterProps> = ({ newStep, onAddLink }) => {
  const { values, photos, sharing, isDisabled } = newStep

  return (
    <View style={sharing.isSharing && styles.veiled}>
      <MediaToolbar
        photos={photos}
        onAddLink={onAddLink}
        isDisabled={isDisabled}
        usedCharacters={values.content.length}
        maxCharacters={STEP_CONTENT_MAX_LENGTH}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  veiled: {
    opacity: 0.6,
  },
})
