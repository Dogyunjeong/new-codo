import { POST_SOURCES, PostSource } from '@base/shared-types'

/** The source in a link can be anything, also 'constructor', which every object has a value for. */
export const findPartnerAppSource = (sourceParam?: string): PostSource | undefined =>
  POST_SOURCES.find((source) => source === sourceParam)
