import React, { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { StepLinkRow } from './StepLinkRow'
import { StepPhotoStrip } from './StepPhotoStrip'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { Theme } from '../../constants/theme'

interface NewStepAttachmentsProps {
  newStep: NewStepOpeningController
  /** The buttons that add photos and a link. False while they stand above the keyboard. */
  mediaToolbar: ReactNode
}

export const NewStepAttachments: React.FC<NewStepAttachmentsProps> = ({
  newStep: { values, changeValues, photos, isDisabled },
  mediaToolbar,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.attachments}>
      {values.photoUris.length > 0 && (
        <StepPhotoStrip
          photoUris={values.photoUris}
          onRemovePhoto={photos.removePhoto}
          onPhotoUnavailable={photos.removeUnavailablePhoto}
          isDisabled={isDisabled}
        />
      )}
      {values.linkUrl !== null && (
        <StepLinkRow
          linkUrl={values.linkUrl}
          onRemove={() => changeValues({ linkUrl: null })}
          isDisabled={isDisabled}
        />
      )}
      {mediaToolbar}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    attachments: {
      gap: theme.spacing.md,
    },
  })
