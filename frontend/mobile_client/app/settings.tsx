import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { SettingsContent } from '../src/components/profile/settings/SettingsContent'
import { Theme } from '../src/constants/theme'
import { useThemedStyles } from '../src/hooks/useThemedStyles'

export default function SettingsRoute() {
  const styles = useThemedStyles(createStyles)

  return (
    <SafeAreaView style={styles.screen}>
      <SettingsContent />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
