import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../../constants/testIds'
import { Button } from '../../common/Button'
import { SettingsButton } from './SettingsButton'

interface OwnProfileActionsProps {
  onEditPress: () => void
  onSettingsPress: () => void
}

export const OwnProfileActions: React.FC<OwnProfileActionsProps> = ({
  onEditPress,
  onSettingsPress,
}) => {
  const { t } = useTranslation()

  return (
    <View style={styles.actions}>
      <Button
        title={t('profile.view.buttons.edit')}
        accessibilityLabel={t('profile.view.buttons.editLabel')}
        variant="outline"
        size="small"
        onPress={onEditPress}
        testID={testIds.profile.editButton}
      />
      <SettingsButton onPress={onSettingsPress} />
    </View>
  )
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
})
