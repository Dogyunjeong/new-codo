import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Button } from '../common/Button'

interface FollowButtonProps {
  name: string
  isFollowed: boolean
  onPress: () => void
  testID: string
}

export const FollowButton: React.FC<FollowButtonProps> = ({ name, isFollowed, onPress, testID }) => {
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
