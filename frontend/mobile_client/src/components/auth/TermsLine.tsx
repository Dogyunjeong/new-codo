import React from 'react'
import { Trans } from 'react-i18next'
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native'
import { legalLinks } from '../../config/legalLinks'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { authTestIds } from './authTestIds'
import { LegalLink } from './LegalLink'

interface TermsLineProps {
  style?: StyleProp<TextStyle>
}

export const TermsLine: React.FC<TermsLineProps> = ({ style }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Text style={[styles.agreement, style]}>
      <Trans
        i18nKey="auth.terms.agreement"
        components={{
          termsLink: <LegalLink address={legalLinks.termsAddress} testID={authTestIds.termsLink} />,
          privacyPolicyLink: (
            <LegalLink
              address={legalLinks.privacyPolicyAddress}
              testID={authTestIds.privacyPolicyLink}
            />
          ),
        }}
      />
    </Text>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    agreement: {
      ...theme.typography.caption,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
