/** The data exists but belongs to something private. Screens show that as if it does not exist. */
export const isPermissionDenied = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'permission-denied'
