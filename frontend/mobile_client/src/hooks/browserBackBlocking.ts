/** Set while the page may not leave this history entry. Expo Router gives every entry an id. */
let blockedEntryId: string | undefined

const returnToBlockedEntry = (event: Event) => {
  if (blockedEntryId === undefined) {
    return
  }

  event.stopImmediatePropagation()

  if (window.history.state?.id === blockedEntryId) {
    return
  }

  // One step at a time, because the browser can go back several entries at once.
  window.history.go(1)
}

/**
 * Makes `blockBrowserBack` work. Call it on web before the router mounts: browsers run
 * these listeners in the order they were added, and only the first can stop the others.
 */
export const listenForBrowserBack = () =>
  window.addEventListener('popstate', returnToBlockedEntry)

/**
 * Keeps the page on the current history entry until the returned function is called.
 *
 * `usePreventRemove` can't do this: on browser back Expo Router replaces the state of
 * its root navigator, and React Navigation then never asks the screens nested in it.
 */
export const blockBrowserBack = (): (() => void) => {
  blockedEntryId = window.history.state?.id

  return () => {
    blockedEntryId = undefined
  }
}
