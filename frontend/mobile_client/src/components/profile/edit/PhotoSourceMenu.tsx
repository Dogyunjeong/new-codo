import { FontAwesome6 } from '@expo/vector-icons'
import React, { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { PhotoSource } from '../../../hooks/profile/useEditProfilePhoto'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SheetClosedObserver } from '../../common/SheetClosedObserver'
import { SheetRow } from '../../common/SheetRow'
import { editProfileTestIds } from './editProfileTestIds'

interface PhotoSourceMenuProps {
  onCloseSheet: () => void
  /** Runs once the sheet around this menu is gone. */
  onSourceChosen: (source: PhotoSource) => void
}

const PHOTO_SOURCES = [
  { source: 'camera', iconName: 'camera', labelKey: 'profile.edit.photo.take' },
  { source: 'gallery', iconName: 'image', labelKey: 'profile.edit.photo.chooseFromGallery' },
] as const

/**
 * iOS can't open the camera or the gallery while the sheet is still closing. The
 * sheet removes its content when it is fully closed, so the choice is handed over
 * at that moment.
 */
export const PhotoSourceMenu: React.FC<PhotoSourceMenuProps> = ({
  onCloseSheet,
  onSourceChosen,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const handOverChoiceRef = useRef(() => {})

  const handleSourcePress = (source: PhotoSource) => {
    handOverChoiceRef.current = () => onSourceChosen(source)
    onCloseSheet()
  }

  return (
    <View>
      <SheetClosedObserver onClosed={() => handOverChoiceRef.current()} />
      {PHOTO_SOURCES.map(({ source, iconName, labelKey }) => (
        <SheetRow
          key={source}
          pressedLook="faded"
          testID={editProfileTestIds.photoSourceButton(source)}
          onPress={() => handleSourcePress(source)}
          accessibilityRole="button"
        >
          <View style={styles.icon}>
            <FontAwesome6 name={iconName} size={18} color={theme.colors.primaryText} solid />
          </View>
          <Text style={styles.label}>{t(labelKey)}</Text>
        </SheetRow>
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    icon: {
      alignItems: 'center',
      width: 24,
    },
    label: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 16,
      color: theme.colors.primaryText,
    },
  })
