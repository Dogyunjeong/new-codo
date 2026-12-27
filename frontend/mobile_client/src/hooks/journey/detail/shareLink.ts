import { createURL } from 'expo-linking'
import { Platform, Share } from 'react-native'
import {
  copyInBrowser,
  hasBrowserShareSheet,
  openBrowserShareSheet,
  SHARE_SHEET_DISMISSED_ERROR,
  ShareOutcome,
} from '../../sharing/browserShareSheet'

export interface SharedLink {
  message: string
  /** A route in this app, such as `journey/123` */
  path: string
}

const shareInBrowser = async ({ message, path }: SharedLink): Promise<ShareOutcome> => {
  const url = createURL(path)

  if (!hasBrowserShareSheet()) {
    return copyInBrowser(url)
  }

  try {
    return await openBrowserShareSheet({ text: message, url }, [SHARE_SHEET_DISMISSED_ERROR])
  } catch {
    return copyInBrowser(url)
  }
}

const shareOnPhone = async ({ message, path }: SharedLink): Promise<ShareOutcome> => {
  // Android has no separate field for a link, so it goes into the message.
  await Share.share({ message: `${message}\n${createURL(path)}` })
  return 'shareSheetClosed'
}

/** In a browser the link is copied when there is no share sheet, or when it fails. */
export const shareLink = (link: SharedLink): Promise<ShareOutcome> => {
  if (Platform.OS === 'web') {
    return shareInBrowser(link)
  }

  return shareOnPhone(link)
}
