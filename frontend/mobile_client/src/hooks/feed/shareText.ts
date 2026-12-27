import { Platform, Share } from 'react-native'

type ShareOutcome = 'shared' | 'copied'

/** What browsers throw when the person closes the share sheet, or when it is already open */
const HARMLESS_WEB_SHARE_ERRORS = ['AbortError', 'InvalidStateError']

const shareTextOnPhone = async (text: string): Promise<ShareOutcome> => {
  await Share.share({ message: text })
  return 'shared'
}

const shareTextOnWeb = async (text: string): Promise<ShareOutcome> => {
  if (!navigator.share) {
    await navigator.clipboard.writeText(text)
    return 'copied'
  }

  try {
    await navigator.share({ text })
  } catch (error) {
    if (!(error instanceof Error) || !HARMLESS_WEB_SHARE_ERRORS.includes(error.name)) {
      throw error
    }
  }

  return 'shared'
}

/** Phones always have a share sheet; many desktop browsers don't, so there the text is copied. */
export const shareText = (text: string): Promise<ShareOutcome> => {
  if (Platform.OS === 'web') {
    return shareTextOnWeb(text)
  }

  return shareTextOnPhone(text)
}
