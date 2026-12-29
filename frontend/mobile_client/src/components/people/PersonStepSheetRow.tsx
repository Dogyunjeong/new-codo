import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Avatar } from '../common/Avatar'
import { SheetRow } from '../common/SheetRow'
import { ShortenedText } from '../common/ShortenedText'

interface PersonStepSheetRowProps {
  personName: string
  avatarUrl?: string
  /** The grey line under the name, such as "Healing • 4h ago" */
  details: string
  /** How the step starts. Empty when the step is photos only. */
  excerpt: string
  onPress: () => void
  accessibilityHint?: string
  testID: string
}

/** Someone's step in a BottomSheet: who wrote it, when, and how it starts. */
export const PersonStepSheetRow: React.FC<PersonStepSheetRowProps> = ({
  personName,
  avatarUrl,
  details,
  excerpt,
  onPress,
  accessibilityHint,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <SheetRow
      pressedLook="faded"
      testID={testID}
      onPress={() => onPress()}
      accessibilityRole="button"
      accessibilityLabel={[personName, details, excerpt].filter(Boolean).join('. ')}
      accessibilityHint={accessibilityHint}
      style={styles.row}
    >
      <Avatar size="medium" src={avatarUrl} name={personName} />
      <View style={styles.texts}>
        <ShortenedText style={styles.personName} maxLines={1}>
          {personName}
        </ShortenedText>
        <Text style={styles.details}>{details}</Text>
        {excerpt !== '' && (
          <ShortenedText style={styles.excerpt} maxLines={2}>
            {excerpt}
          </ShortenedText>
        )}
      </View>
    </SheetRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      alignItems: 'flex-start',
    },
    texts: {
      flex: 1,
      minWidth: 0,
    },
    personName: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    details: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    excerpt: {
      ...theme.typography.body,
      marginTop: theme.spacing.xs,
      color: theme.colors.primaryText,
    },
  })
