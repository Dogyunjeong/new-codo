import { createChangeChannel } from '../hooks/changes/changeChannel'

/** Publishes the id of an own journey after it was changed or deleted, from any screen. */
export const journeyChangeChannel = createChangeChannel<string>()
