import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { useAuth } from '../../../contexts/AuthContext'
import { useStepNavigation } from '../../../hooks/feed/useStepNavigation'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import type { Theme } from '../../../constants/theme'
import { ShareBar } from '../../home/ShareBar'
import { journeyTestIds } from '../journeyTestIds'

interface OwnJourneyShareBarProps {
  journeyId: string
}

/** Home's share bar; here the step it adds goes into this journey. */
export const OwnJourneyShareBar: React.FC<OwnJourneyShareBarProps> = ({ journeyId }) => {
  const styles = useThemedStyles(createStyles)
  const { user } = useAuth()
  const { showModal } = useAddStepModal()
  const { openAuthor } = useStepNavigation()

  if (!user) {
    return null
  }

  return (
    <View style={styles.bar} testID={journeyTestIds.detail.shareBar}>
      <ShareBar
        avatarUrl={user.photoURL ?? undefined}
        userName={user.displayName ?? user.username}
        onAvatarPress={() => openAuthor(user.userId)}
        onAddStepPress={() => showModal({ journeyId })}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The bar brings its own space at the sides and below, which the list already has.
    bar: {
      marginTop: theme.spacing.md,
      marginHorizontal: -theme.spacing.lg,
      marginBottom: -theme.spacing.lg,
    },
  })
