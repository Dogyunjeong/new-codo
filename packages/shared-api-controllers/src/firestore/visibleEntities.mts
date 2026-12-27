import {
  getDocsFromServer,
  limit,
  query,
  startAfter,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { snapshotsToEntities } from './mappers.mts';

/**
 * The first `wantedCount` visible results of a query. Rules cannot leave hidden
 * people out of a query, so this loads on past them until it has enough
 * results or none are left. Give the query no limit of its own.
 */
export const fetchVisibleEntities = async <T,>(
  entitiesQuery: Query,
  isVisible: (entity: T) => boolean,
  wantedCount: number,
): Promise<T[]> => {
  const loadOn = async (
    foundEntities: T[],
    lastLoadedDocument?: QueryDocumentSnapshot,
  ): Promise<T[]> => {
    const position = lastLoadedDocument ? [startAfter(lastLoadedDocument)] : [];
    const snapshot = await getDocsFromServer(query(entitiesQuery, ...position, limit(wantedCount)));
    const visibleEntities = [
      ...foundEntities,
      ...snapshotsToEntities<T>(snapshot).filter(isVisible),
    ];
    const isEverythingLoaded = snapshot.size < wantedCount;

    if (isEverythingLoaded || visibleEntities.length >= wantedCount) {
      return visibleEntities.slice(0, wantedCount);
    }

    return loadOn(visibleEntities, snapshot.docs[snapshot.size - 1]);
  };

  return loadOn([]);
};
