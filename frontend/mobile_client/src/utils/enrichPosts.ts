/**
 * Author hydration for Firestore posts.
 *
 * Firestore `ProgressPost` docs carry only `userId`, but the UI renders the
 * author's name/avatar. This batch-fetches each distinct author once and
 * attaches a `user` field the post mappers already understand.
 */

interface AuthorLite {
  name: string;
  avatar?: string;
  username?: string;
}

interface StoredUserLike {
  displayName?: string;
  username?: string;
  avatarUrl?: string;
}

export async function enrichPostsWithAuthors<T extends { userId?: string }>(
  posts: T[],
  fetchUser: (userId: string) => Promise<StoredUserLike | null>,
): Promise<Array<T & { user?: AuthorLite }>> {
  const ids = Array.from(
    new Set(posts.map((p) => p.userId).filter((id): id is string => !!id)),
  );

  if (ids.length === 0) {
    return posts;
  }

  const users = await Promise.all(ids.map((id) => fetchUser(id).catch(() => null)));

  const byId = new Map<string, StoredUserLike | null>();
  ids.forEach((id, index) => byId.set(id, users[index]));

  return posts.map((post) => {
    const author = post.userId ? byId.get(post.userId) : null;

    if (!author) {
      return post;
    }

    return {
      ...post,
      user: {
        name: author.displayName || author.username || 'User',
        avatar: author.avatarUrl,
        username: author.username,
      },
    };
  });
}
