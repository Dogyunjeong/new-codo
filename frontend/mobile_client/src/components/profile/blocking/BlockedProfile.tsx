import type { AuthorDetails } from '@base/shared-types'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useFocusAfterBlockDialog } from '../../../hooks/profile/useFocusAfterBlockDialog'
import { useUnblockPerson } from '../../../hooks/profile/useUnblockPerson'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Avatar } from '../../common/Avatar'
import { Button } from '../../common/Button'
import { createCenteredStateStyles } from '../../common/centeredStateStyles'
import { getFirstName, getPersonName } from '../../people/personNames'
import { blockingTestIds } from './blockingTestIds'

interface BlockedProfileProps {
  person: AuthorDetails
  /** The person was blocked on this screen just now, instead of before it opened. */
  isJustBlocked: boolean
}

/** All there is to see of a person the signed-in user blocked. */
export const BlockedProfile: React.FC<BlockedProfileProps> = ({ person, isJustBlocked }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const unblockPerson = useUnblockPerson()
  const [isUnblocking, setIsUnblocking] = useState(false)
  const textsRef = useFocusAfterBlockDialog(isJustBlocked)
  const name = getPersonName(person)

  const handleUnblockPress = async () => {
    setIsUnblocking(true)
    const isUnblocked = await unblockPerson(person)
    setIsUnblocking(false)

    if (isUnblocked) {
      AccessibilityInfo.announceForAccessibility(t('profile.blocking.toasts.unblocked', { name }))
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      testID={blockingTestIds.blockedProfile}
    >
      <Avatar size="xlarge" src={person.avatarUrl} name={name} />
      <View ref={textsRef} tabIndex={-1} style={styles.texts}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('profile.blocking.blockedProfile.title', { name })}
        </Text>
        <Text style={styles.message}>
          {t('profile.blocking.blockedProfile.message', { firstName: getFirstName(person) })}
        </Text>
      </View>
      <Button
        title={t('profile.blocking.unblock')}
        accessibilityLabel={t('profile.blocking.unblockLabel', { name })}
        loading={isUnblocking}
        onPress={handleUnblockPress}
        testID={blockingTestIds.blockedProfileUnblockButton}
      />
    </ScrollView>
  )
}

const createStyles = (theme: Theme) => {
  const centeredStateStyles = createCenteredStateStyles(theme)

  return StyleSheet.create({
    // Laid out like the shared notices, which have an icon where the photo is.
    content: {
      ...centeredStateStyles.container,
      gap: theme.spacing.lg,
    },
    texts: centeredStateStyles.texts,
    title: centeredStateStyles.title,
    message: centeredStateStyles.message,
  })
}
