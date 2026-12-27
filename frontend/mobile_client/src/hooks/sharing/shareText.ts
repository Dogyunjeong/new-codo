import { Platform, Share } from 'react-native'
import {
  copyInBrowser,
  hasBrowserShareSheet,
  openBrowserShareSheet,
  SHARE_SHEET_DISMISSED_ERROR,
  ShareOutcome,
} from './browserShareSheet'

interface ShareTextOptions {
  /** Names of browser errors that count as a closed share sheet. Any other error is thrown. */
  harmlessBrowserErrors?: readonly string[]
}

const shareTextOnPhone = async (text: string): Promise<ShareOutcome> => {
  await Share.share({ message: text })
  return 'shareSheetClosed'
}

const shareTextInBrowser = (
  text: string,
  harmlessBrowserErrors: readonly string[],
): Promise<ShareOutcome> => {
  if (!hasBrowserShareSheet()) {
    return copyInBrowser(text)
  }

  return openBrowserShareSheet({ text }, harmlessBrowserErrors)
}

/**
 * Opens the system's share sheet. Phones always have one; a browser without one
 * copies the text instead. Only browsers report a closed sheet as an error.
 */
export const shareText = (
  text: string,
  { harmlessBrowserErrors = [SHARE_SHEET_DISMISSED_ERROR] }: ShareTextOptions = {},
): Promise<ShareOutcome> => {
  if (Platform.OS === 'web') {
    return shareTextInBrowser(text, harmlessBrowserErrors)
  }

  return shareTextOnPhone(text)
}
