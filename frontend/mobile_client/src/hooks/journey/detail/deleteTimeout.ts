/**
 * On a connection that hangs a delete may never end, and the open dialog can't be
 * closed meanwhile. Long enough for a journey with many steps.
 */
export const DELETE_TIMEOUT_MS = 30_000
