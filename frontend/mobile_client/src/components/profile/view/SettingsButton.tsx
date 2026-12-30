import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { testIds } from '../../../constants/testIds'
import { IconButton } from '../../common/IconButton'

interface SettingsButtonProps {
  onPress: () => void
}

export const SettingsButton: React.FC<SettingsButtonProps> = ({ onPress }) => {
  const { t } = useTranslation()

  return (
    <IconButton
      iconName="gear"
      accessibilityLabel={t('profile.view.buttons.settingsLabel')}
      onPress={onPress}
      style={styles.button}
      testID={testIds.profile.settingsButton}
    />
  )
}

const styles = StyleSheet.create({
  // Lines the 18px icon up with the screen's edge spacing, and brings it close to Edit.
  button: {
    marginLeft: -5,
    marginRight: -13,
  },
})
