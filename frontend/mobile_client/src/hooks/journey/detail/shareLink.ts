import { createURL } from 'expo-linking'
import { Platform, Share } from 'react-native'

export interface SharedLink {
  message: string
  /** A route in this app, such as `journey/123` */
  path: string
}

export type ShareResult = 'shared' | 'copied'

const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === 'AbortError'

const copyInBrowser = async (url: string): Promise<ShareResult> => {
  await navigator.clipboard.writeText(url)
  return 'copied'
}

const shareInBrowser = async ({ message, path }: SharedLink): Promise<ShareResult> => {
  const url = createURL(path)

  if (typeof navigator.share !== 'function') {
    return copyInBrowser(url)
  }

  try {
    await navigator.share({ text: message, url })
    return 'shared'
  } catch (error) {
    // The person closed the share window, which is not a failure.
    if (isAbortError(error)) {
      return 'shared'
    }

    return copyInBrowser(url)
  }
}

const shareOnPhone = async ({ message, path }: SharedLink): Promise<ShareResult> => {
  // Android has no separate field for a link, so it goes into the message.
  await Share.share({ message: `${message}\n${createURL(path)}` })
  return 'shared'
}

/** Many desktop browsers have no share window, so the web can fall back to copying the link. */
export const shareLink = (link: SharedLink): Promise<ShareResult> => {
  if (Platform.OS === 'web') {
    return shareInBrowser(link)
  }

  return shareOnPhone(link)
}
