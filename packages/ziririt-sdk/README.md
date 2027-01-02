# @ziririt/sdk

Lets people share posts from your app in Ziririt, and see, react to, report and delete the
posts shared from your app, on their own or mixed into your app's own list. It has no screens and no dependencies, and runs
wherever `fetch` does, React Native with Hermes included.

## Install

The package is not on npm. Make a tarball in this repo, after `yarn install`:

```sh
cd packages/ziririt-sdk
npm pack            # builds and writes ziririt-sdk-0.4.0.tgz
```

Copy it into your app's repo, for example to `vendor/`, and install it there:

```sh
npm install ./vendor/ziririt-sdk-0.4.0.tgz
# or: yarn add @ziririt/sdk@file:./vendor/ziririt-sdk-0.4.0.tgz
```

Commit the tarball, so that your build servers find it too.

## Set up

```ts
// ziririt.ts
import { getAuth, getIdToken } from 'firebase/auth';
import { createZiriritClient } from '@ziririt/sdk';

export const ziririt = createZiriritClient({
  baseUrl: 'https://YOUR-ZIRIRIT-SERVER',
  getToken: async (forceRefresh) => {
    const user = getAuth().currentUser;
    return user ? getIdToken(user, forceRefresh) : null;
  },
});
```

With `@react-native-firebase/auth` only the import differs.

| Option                   |                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `baseUrl`                | Ziririt's server, without `/api/...`. Must be `https://`, except for localhost, `10.0.2.2` (the Android emulator's name for your computer) and private network addresses. |
| `getToken(forceRefresh)` | The token of the person signed in to your app, or `null`. Asked before every request.                                                                                     |
| `fetch`                  | Optional. Used in place of the global one.                                                                                                                                |
| `timeoutMs`              | Optional, 15000 by default. The longest a whole call may take, getting the token included.                                                                                |

## A Share button

The button is yours. When it is pressed:

```ts
import { ZiriritError } from '@ziririt/sdk';
import { ziririt } from './ziririt';

// Once for each thing to share, and saved with it before the first try.
const shareId = ziririt.createShareId();

const share = async () => {
  try {
    const post = await ziririt.sharePost({
      shareId,
      content: 'I finished 10 lessons of Korean!',
      learningLanguage: 'ko',
      kind: 'lessons',
      tags: ['beginner'],
      data: { lessons: 10, course: 'ko-basics' },
      isMilestone: true,
      displayName: 'Mina',
    });
    // Shared. Keep post.id if you want to show or delete it later.
  } catch (error) {
    if (error instanceof ZiriritError && error.isRetryable) {
      // Offer to try again, with the same shareId.
    } else {
      // For 'account-required', ask the person to make an account first.
    }
  }
};
```

- `content` is what people in Ziririt read. Let the person see it, and change it, first.
- `learningLanguage` puts the post in a journey for that language, such as "Learning
  Korean". For anything else, give a `journey: { key, title, category? }` of your own. One
  of the two is needed.
- Send the short code of a language: `ko`, not `ko-KR`. Filters find only the code you sent,
  and Ziririt's page for your app offers only the ones in `PARTNER_APPS` of
  `packages/shared-types`. For Woojoolearn these are `ko`, `en`, `de`, `ru`, `fr`, `id`,
  `ms`, `hi` and `vi`.
- `kind`, `tags` and `data` are for your own [cards](#your-own-cards) and
  [filters](#filters). They are public too.
- Ziririt puts the post in the community of your app, for Woojoolearn "language learning".
  That is public as well, and you cannot choose another one.

## Ziririt posts in your own list

`createMixedFeed` loads your list and Ziririt's side by side and puts them together. You
keep your own database, paging and cards.

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { createMixedFeed, type MixedFeedEntry } from '@ziririt/sdk';
import { ziririt } from './ziririt';

const createFeed = () =>
  createMixedFeed({
    // Any type of cursor works, such as the last document of a Firestore page.
    loadOwnPage: async (cursor: CommunityCursor | null) => {
      const { posts, last } = await loadCommunityPosts(cursor);
      return { items: posts, nextCursor: last };
    },
    getOwnKey: (post) => post.id,
    loadZiriritPage: (cursor) => ziririt.listPosts({ cursor, learningLanguage: 'ko' }),
    placement: { type: 'every', ownPosts: 5, startAfter: 2 },
    onZiriritError: (error) => console.warn('Ziririt is not available', error),
  });

const CommunityScreen = () => {
  const feed = useRef<ReturnType<typeof createFeed> | null>(null);
  feed.current ??= createFeed();
  const [entries, setEntries] = useState<readonly MixedFeedEntry<CommunityPost>[]>([]);
  const [hasFailed, setHasFailed] = useState(false);

  const loadMore = useCallback(async () => {
    try {
      setEntries(await feed.current!.loadMore());
      setHasFailed(false);
    } catch {
      setHasFailed(true); // Your own list failed. loadMore() tries again.
    }
  }, []);

  const refresh = () => {
    feed.current!.reset();
    return loadMore();
  };

  useEffect(() => void loadMore(), [loadMore]);

  return (
    <List
      data={entries}
      keyExtractor={(entry) => entry.key}
      renderItem={({ item: entry }) =>
        entry.type === 'own' ? (
          <CommunityCard post={entry.item} />
        ) : (
          <ZiriritCard post={entry.post} />
        )
      }
      onEndReached={loadMore}
      onRefresh={refresh}
    />
  );
};
```

`List` stands for `FlatList` or anything like it.

If one action of yours saves a post in your own list and also shares it in Ziririt, people
would see it twice. Put your own id in `data` when you share, and take such posts out with
`remove`, or keep the two buttons apart.

A list that your app loads in one go, also a shuffled one, works too. Its order stays:

```ts
createMixedFeed({
  loadOwnPage: async () => ({ items: shuffledPosts, nextCursor: null }),
  getOwnKey: (post) => post.id,
  loadZiriritPage: (cursor) => ziririt.listPosts({ cursor }),
  placement: { type: 'every', ownPosts: 3 },
  afterOwnEnds: 'nothing', // Or the rest of Ziririt's posts would follow.
});
```

You can also mix by yourself: every post from `listPosts` and `getPost` has all that a card
needs, `type: 'ziririt'` included, and every action takes its `id`, wherever you show it.

### Placement

| `placement`                                                                |                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{ type: 'time', getOwnTime }`                                             | Newest first. Your pages must come newest first too. `getOwnTime(item)` gives a `Date`, milliseconds or an ISO string; for a Firestore `Timestamp`, `item.createdAt.toMillis()`. At the same time, yours comes first. |
| `{ type: 'every', ownPosts: 5, startAfter: 2 }`                            | One Ziririt post after your first 2, then one after every 5. Without `startAfter`, the first one comes after 5 too. 0 puts one at the top.                                                                            |
| `({ item, post, ownCount, ziriritCount, previous }) => 'own' or 'ziririt'` | Your own rule. Asked which of the next two comes first, for each place where both sides have one.                                                                                                                     |

| Option            |                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `loadZiriritPage` | Leave it out, or give `null`, to switch Ziririt off. It can also filter: load a page, and return fewer `posts` with the same `nextCursor`. |
| `pageSize`        | How many entries `loadMore()` adds, 20 by default. The size of the pages you load can differ.                                              |
| `afterOwnEnds`    | After your last post: `'ziririt'` (the default) goes on with the rest of Ziririt's, `'nothing'` ends the list.                             |
| `ziriritWaitMs`   | How long your posts may wait for Ziririt in one `loadMore()`, 1000 by default.                                                             |
| `onZiriritError`  | Told once when Ziririt fails or is too slow, and again only after it worked in between or after `reset()`.                                 |

| The feed             |                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `loadMore()`         | Gives **all** entries so far, not only the new ones. Calls at the same time share one load. |
| `entries`, `hasMore` | The same entries, and whether more can come.                                                |
| `reset()`            | Starts over, for a refresh or after signing in. Drops what is still loading.                |
| `remove(predicate)`  | Takes entries out, and keeps them out of later pages. Gives all entries.                    |
| `replace(entry)`     | Swaps the entry with the same `key`, such as after a reaction. Gives all entries.           |

```ts
// After a block, and after deleting a post:
await ziririt.blockPerson(userId);
setEntries(feed.remove((e) => e.type === 'ziririt' && e.post.author.userId === userId));

// After a reaction:
const state = await ziririt.react(entry.post.id);
setEntries(feed.replace({ ...entry, post: { ...entry.post, ...state } }));
```

### When Ziririt has trouble

Your own posts always go on. If Ziririt is down, slow, or the person is signed out or a
guest, the list shows yours alone, and each `loadMore()` asks Ziririt again without
waiting for it. When it is back:

- With `every` or your own rule, its posts come from there on. None is lost.
- By `time`, posts that are newer than what the list already shows have no place any more.
  They are left out until `reset()`, and older ones come as usual.

With `afterOwnEnds: 'ziririt'`, `hasMore` stays true while Ziririt is down, and `loadMore()`
may add nothing. Call it when the person scrolls, not in a loop until `hasMore` is false.

## Your own cards

A post shared with `kind` and `data` brings back the facts, so that your app can show it
its own way and in the reader's language:

```tsx
const ZiriritCard = ({ post }: { post: PartnerPost }) => {
  if (post.kind === 'lessons' && typeof post.data?.lessons === 'number') {
    return <LessonsCard author={post.author} lessons={post.data.lessons} />;
  }
  return <TextCard author={post.author} text={post.content} />;
};
```

`tags` and `photoUrls` are always lists. `photoUrls` is empty for now: posts cannot be shared
with photos yet.

Always keep the card with `content`: older versions of your app meet kinds they do not
know, and `data` can have other fields than you expect.

## Filters

`listPosts` takes filters, also in `loadZiriritPage`. Each one narrows the list further:

```ts
ziririt.listPosts({ learningLanguage: 'ko', tag: 'beginner' });
```

| Filter             | Finds posts                                        | Goes together with           |
| ------------------ | -------------------------------------------------- | ---------------------------- |
| `learningLanguage` | with exactly this code: `ko` does not find `ko-KR` | each of the others           |
| `kind`             | of this kind                                       | `learningLanguage`, `author` |
| `tag`              | that have it among their `tags`                    | only `learningLanguage`      |
| `author`           | of this `userId`, or the person's own with `'me'`  | `learningLanguage`, `kind`   |

Any other mix fails with `invalid-request`, and so does an empty filter.

## Calls

| Call                                                                                                            | Gives                               |                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sharePost({ shareId, content, learningLanguage?, journey?, kind?, tags?, data?, isMilestone?, displayName? })` | `PartnerPost`                       | Makes a public post. `content` has 1 to 500 characters, `displayName` at most 50, `data` at most 20 fields and 2000 characters as JSON. At most 5 `tags`, all different. Each tag and `kind` has 1 to 40 lowercase letters, digits or `-`. |
| `getPost(postId)`                                                                                               | `PartnerPost`                       |                                                                                                                                                                                                                                            |
| `listPosts({ limit?, cursor?, learningLanguage?, kind?, tag?, author? })`                                       | `{ posts, nextCursor }`             | Posts shared from your app, newest first. 20 a page, at most 50. Pass `nextCursor` as `cursor` for the next page; `null` means there is none. The rest are [filters](#filters).                                                            |
| `deletePost(postId)`                                                                                            |                                     | Deletes the person's own post.                                                                                                                                                                                                             |
| `react(postId)`                                                                                                 | `{ reactionsCount, isReactedByMe }` |                                                                                                                                                                                                                                            |
| `undoReaction(postId)`                                                                                          | `{ reactionsCount, isReactedByMe }` |                                                                                                                                                                                                                                            |
| `reportPost(postId, reason)`                                                                                    |                                     | `reason` is one of `REPORT_REASONS`.                                                                                                                                                                                                       |
| `listBlockedPeople()`                                                                                           | `{ people }`                        |                                                                                                                                                                                                                                            |
| `blockPerson(userId)`                                                                                           |                                     | Takes the `author.userId` of a post.                                                                                                                                                                                                       |
| `unblockPerson(userId)`                                                                                         |                                     |                                                                                                                                                                                                                                            |
| `deleteMyData()`                                                                                                |                                     | Deletes what Ziririt keeps about the person.                                                                                                                                                                                               |
| `createShareId()`                                                                                               | `string`                            | A new id for one post. Does not ask the server.                                                                                                                                                                                            |

**Every call is safe to repeat.** Sharing again with the same `shareId` gives the post
from before, and deleting, reacting, reporting or blocking twice is the same as once. The
SDK does not repeat calls for you. The one exception: when Ziririt refuses the token, it
asks `getToken(true)` for a new one and tries once more.

## Errors

Every call fails with a `ZiriritError`. It has a `code`, the HTTP `status` (`null` when
there was no answer) and `isRetryable`. Its `message` is for developers, not for your
users. It never contains the token.

| `code`                 | Meaning                                                                                            | `isRetryable`                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `network`              | Ziririt, or the login service behind `getToken`, could not be reached.                             | yes                                                  |
| `timeout`              | No answer within `timeoutMs`. The call may still have worked; repeat it to be sure.                | yes                                                  |
| `not-signed-in`        | Nobody is signed in, or the token was refused twice.                                               | no                                                   |
| `account-required`     | The person is a guest. They need a real account first.                                             | no                                                   |
| `invalid-request`      | Something you passed is not valid.                                                                 | no                                                   |
| `blocked`              | One of the two people blocked the other.                                                           | no                                                   |
| `not-found`            | There is no such post, or the person may not see it.                                               | no                                                   |
| `deletion-in-progress` | The person's data is being deleted right now.                                                      | yes, a bit later                                     |
| `server-error`         | Ziririt failed, or something else answered in its place, such as the login page of a public Wi-Fi. | yes, unless `status` is a 4xx other than 408 and 429 |

`createZiriritClient` and `createMixedFeed` themselves throw `invalid-request` for an option
that is not valid.

## What your app must tell people

- **Before the first share:** the post is public. Everyone in Ziririt can find it in its
  community and read it, and see the display name, `kind`, `tags` and `data`, not only
  people in your app. Share only when the person chooses to.
- **When they delete their account:** their Ziririt posts and data are deleted too. Call
  `deleteMyData()` and wait for it to succeed **before** you delete the account. Without
  the account there is no token, and then nobody can ask Ziririt to delete the data.

Also give people a way to report a post, block its author and delete their own posts.

## Work on the SDK

```sh
yarn typecheck
yarn test
yarn build
```

The types, limits and error codes come from `packages/shared-types/src/partners` and are
copied into the build, so make a new tarball when they change.
