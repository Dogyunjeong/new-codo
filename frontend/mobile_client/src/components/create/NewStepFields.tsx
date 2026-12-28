import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { NewStepOptions } from './NewStepOptions'
import { NewStepStory } from './NewStepStory'
import { StepLinkRow } from './StepLinkRow'
import { StepPhotoStrip } from './StepPhotoStrip'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { NewStepPicker } from './newStepTypes'
import type { Theme } from '../../constants/theme'

interface NewStepFieldsProps {
  newStep: NewStepOpeningController
  onOpenPicker: (picker: NewStepPicker) => void
  onShare: () => void
}

export const NewStepFields: React.FC<NewStepFieldsProps> = ({ newStep, onOpenPicker, onShare }) => {
  const styles = useThemedStyles(createStyles)
  const { values, changeValues, photos, sharing, isDisabled } = newStep
  const hasPhotos = values.photoUris.length > 0

  return (
    <>
      <NewStepStory newStep={newStep} onOpenPicker={onOpenPicker} onShare={onShare} />
      {(hasPhotos || values.linkUrl) && (
        <View style={styles.attachments}>
          {hasPhotos && (
            <StepPhotoStrip
              photoUris={values.photoUris}
              onRemovePhoto={photos.removePhoto}
              onPhotoUnavailable={photos.removeUnavailablePhoto}
              isDisabled={isDisabled}
            />
          )}
          {values.linkUrl && (
            <StepLinkRow
              linkUrl={values.linkUrl}
              onRemove={() => changeValues({ linkUrl: null })}
              isDisabled={isDisabled}
            />
          )}
        </View>
      )}
      <View style={[styles.options, sharing.isSharing && styles.veiled]}>
        <NewStepOptions
          values={values}
          changeValues={changeValues}
          isDisabled={isDisabled}
          onOpenPicker={onOpenPicker}
        />
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    attachments: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
    },
    options: {
      paddingTop: theme.spacing.lg,
    },
    veiled: {
      opacity: 0.6,
    },
  })
