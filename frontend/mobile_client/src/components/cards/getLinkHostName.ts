/** "https://www.example.com/a" -> "example.com". Text that isn't a full URL is shown as it is. */
export const getLinkHostName = (linkUrl: string): string => {
  try {
    return new URL(linkUrl).hostname.replace(/^www\./, '') || linkUrl
  } catch {
    return linkUrl
  }
}
