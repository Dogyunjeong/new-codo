import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Button } from '../common/Button'

interface FollowToggleButtonProps {
  name: string
  isFollowed: boolean
  onPress: () => void
  testID: string
}

/** Only shows the state. The list it is in asks and saves, unlike the profile's FollowButton. */
export const FollowToggleButton: React.FC<FollowToggleButtonProps> = ({
  name,
  isFollowed,
  onPress,
  testID,
}) => {
  const { t } = useTranslation()

  if (isFollowed) {
    return (
      <Button
        title={t('discover.following')}
        accessibilityLabel={t('discover.unfollowLabel', { name })}
        variant="outline"
        size="small"
        style={styles.button}
        onPress={onPress}
        testID={testID}
      />
    )
  }

  return (
    <Button
      title={t('discover.follow')}
      accessibilityLabel={t('discover.followLabel', { name })}
      size="small"
      style={styles.button}
      onPress={onPress}
      testID={testID}
    />
  )
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 16,
  },
})
