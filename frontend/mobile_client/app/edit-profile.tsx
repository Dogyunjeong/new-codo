import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EditProfileContent } from '../src/components/profile/edit/EditProfileContent'
import { Theme } from '../src/constants/theme'
import { useThemedStyles } from '../src/hooks/useThemedStyles'

export default function EditProfileRoute() {
  const styles = useThemedStyles(createStyles)

  return (
    <SafeAreaView style={styles.screen}>
      <EditProfileContent />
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
