interface LegalLinks {
  termsAddress: string | null
  privacyPolicyAddress: string | null
}

/**
 * The web pages behind "Terms" and "Privacy Policy". The product owner has to
 * provide both before release. A word becomes a link once its address is set.
 */
export const legalLinks: LegalLinks = {
  termsAddress: null,
  privacyPolicyAddress: null,
}
