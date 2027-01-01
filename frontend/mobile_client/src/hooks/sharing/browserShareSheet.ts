export type ShareOutcome = 'shareSheetClosed' | 'copied'

/** What browsers throw when the person closes the share sheet, which is not a failure. */
export const SHARE_SHEET_DISMISSED_ERROR = 'AbortError'
/** What browsers throw when a share sheet is already open. */
export const SHARE_SHEET_ALREADY_OPEN_ERROR = 'InvalidStateError'

/** Many desktop browsers have no share sheet. */
export const hasBrowserShareSheet = (): boolean => typeof navigator.share === 'function'

export const copyInBrowser = async (text: string): Promise<ShareOutcome> => {
  await navigator.clipboard.writeText(text)
  return 'copied'
}

/** Throws the browser's error, unless its name is one of `harmlessErrorNames`. */
export const openBrowserShareSheet = async (
  shareData: ShareData,
  harmlessErrorNames: readonly string[],
): Promise<ShareOutcome> => {
  try {
    await navigator.share(shareData)
  } catch (error) {
    if (!(error instanceof Error) || !harmlessErrorNames.includes(error.name)) {
      throw error
    }
  }

  return 'shareSheetClosed'
}
