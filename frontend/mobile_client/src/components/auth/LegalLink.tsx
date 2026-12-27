import React, { PropsWithChildren } from 'react'
import { useTranslation } from 'react-i18next'
import { Linking, StyleSheet, Text } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { useToast } from '../common/Toast'

interface LegalLinkProps {
  /** Without an address the words stay plain text. */
  address: string | null
  testID: string
}

/** Words inside a sentence that open a web page. */
export const LegalLink: React.FC<PropsWithChildren<LegalLinkProps>> = ({
  address,
  testID,
  children,
}) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const styles = useThemedStyles(createStyles)

  if (!address) {
    return <Text>{children}</Text>
  }

  const openPage = async () => {
    try {
      await Linking.openURL(address)
    } catch {
      showToast({ message: t('auth.terms.openFailed'), variant: 'error' })
    }
  }

  return (
    <Text testID={testID} accessibilityRole="link" onPress={openPage} style={styles.link}>
      {children}
    </Text>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    link: {
      fontFamily: fontFamilies.medium,
      color: theme.colors.primaryText,
      textDecorationLine: 'underline',
    },
  })
