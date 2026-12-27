/** "example.com" with at least one dot; a port may follow. No "user@", which can disguise the real site. */
const WEB_ADDRESS_PATTERN = /^https?:\/\/([a-z\d_\u0080-\uFFFF-]+\.)+[a-z\d\u0080-\uFFFF-]+(:\d{1,5})?([/?#].*)?$/i

/**
 * Turns typed text into the address to save, or null when it is not a full
 * http(s) address. firestore.rules accept any `https?://` followed by text
 * without spaces, so every address that passes here passes there too.
 */
export const parseLinkUrl = (typedText: string): string | null => {
  const linkUrl = typedText.trim()

  if (/\s/.test(linkUrl) || !WEB_ADDRESS_PATTERN.test(linkUrl)) {
    return null
  }

  return linkUrl.replace(/^https?/i, (scheme) => scheme.toLowerCase())
}
