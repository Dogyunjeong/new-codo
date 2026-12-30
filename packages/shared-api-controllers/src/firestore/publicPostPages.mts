import type { QueryConstraint } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { fetchVisiblePosts, newestPostsFirst, onlyPublicPosts } from './postQueries.mts';
import { afterCursor, POSTS_TO_LOAD_PER_PAGE } from './stepPages.mts';
import type { ProgressPost } from './types.mts';

/** The newest public posts after the cursor: enough for one page and to know of a next one. */
export const fetchPublicPostPage = async (
  ctx: FirestoreContext,
  hiddenUserIds: Set<string>,
  cursor: string | undefined,
  ...filters: QueryConstraint[]
): Promise<ProgressPost[]> =>
  fetchVisiblePosts(
    ctx,
    hiddenUserIds,
    POSTS_TO_LOAD_PER_PAGE,
    onlyPublicPosts,
    ...filters,
    ...newestPostsFirst,
    ...afterCursor(cursor),
  );
