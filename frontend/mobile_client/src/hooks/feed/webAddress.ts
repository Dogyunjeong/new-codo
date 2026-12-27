/**
 * The address to open for a link somebody typed, or null when it isn't a web
 * page: links such as `javascript:` or `tel:` must never run from a step.
 */
export const toWebAddress = (url: string): string | null => {
  const trimmedUrl = url.trim()

  if (/^https?:\/\//i.test(trimmedUrl)) {
    return trimmedUrl
  }

  if (trimmedUrl === '' || trimmedUrl.includes(':')) {
    return null
  }

  return `https://${trimmedUrl}`
}
