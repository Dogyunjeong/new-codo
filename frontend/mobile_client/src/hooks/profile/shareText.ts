import { Platform, Share } from 'react-native'

type ShareOutcome = 'shareSheetClosed' | 'copied'

const shareTextOnPhone = async (text: string): Promise<ShareOutcome> => {
  await Share.share({ message: text })
  return 'shareSheetClosed'
}

const isClosedByPerson = (error: unknown) => error instanceof Error && error.name === 'AbortError'

const shareTextInBrowser = async (text: string): Promise<ShareOutcome> => {
  if (typeof navigator.share !== 'function') {
    await navigator.clipboard.writeText(text)
    return 'copied'
  }

  try {
    await navigator.share({ text })
  } catch (error) {
    if (!isClosedByPerson(error)) {
      throw error
    }
  }

  return 'shareSheetClosed'
}

/**
 * Opens the system's share sheet. Many desktop browsers have none, so there the
 * text goes to the clipboard. Only browsers report a closed sheet as an error.
 */
export const shareText = (text: string): Promise<ShareOutcome> => {
  if (Platform.OS === 'web') {
    return shareTextInBrowser(text)
  }

  return shareTextOnPhone(text)
}
