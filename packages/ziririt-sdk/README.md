# @ziririt/sdk

Lets people share a milestone from your app in Ziririt, and see, react to, report and
delete the posts shared from your app. It has no screens and no dependencies, and runs
wherever `fetch` does, React Native with Hermes included.

## Install

The package is not on npm. Make a tarball in this repo, after `yarn install`:

```sh
cd packages/ziririt-sdk
npm pack            # builds and writes ziririt-sdk-0.1.0.tgz
```

Copy it into your app's repo, for example to `vendor/`, and install it there:

```sh
npm install ./vendor/ziririt-sdk-0.1.0.tgz
# or: yarn add @ziririt/sdk@file:./vendor/ziririt-sdk-0.1.0.tgz
```

Commit the tarball, so that your build servers find it too.

## Use

```ts
import { getAuth, getIdToken } from 'firebase/auth';
import { createZiriritClient, ZiriritError } from '@ziririt/sdk';

export const ziririt = createZiriritClient({
  baseUrl: 'https://YOUR-ZIRIRIT-SERVER',
  getToken: async (forceRefresh) => {
    const user = getAuth().currentUser;
    return user ? getIdToken(user, forceRefresh) : null;
  },
});

// Once per milestone. Save the id with the milestone before the first try.
const shareId = ziririt.createShareId();

try {
  const post = await ziririt.shareMilestone({
    shareId,
    content: 'I learned my first 100 words!',
    learningLanguage: 'ko',
    displayName: 'Mina',
  });
} catch (error) {
  if (error instanceof ZiriritError && error.isRetryable) {
    // Offer to try again, with the same shareId.
  }
}
```

With `@react-native-firebase/auth` only the import differs.

| Option                   |                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `baseUrl`                | Ziririt's server, without `/api/...`. Must be `https://`, except for localhost, `10.0.2.2` (the Android emulator's name for your computer) and private network addresses. |
| `getToken(forceRefresh)` | The token of the person signed in to your app, or `null`. Asked before every request.                                                                                     |
| `fetch`                  | Optional. Used in place of the global one.                                                                                                                                |
| `timeoutMs`              | Optional, 15000 by default. The longest a whole call may take, getting the token included.                                                                                |

## Calls

| Call                                                                   | Gives                               |                                                                                                                                               |
| ---------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `shareMilestone({ shareId, content, learningLanguage, displayName? })` | `PartnerPost`                       | Makes a public post. `content` has 1 to 500 characters, `displayName` at most 50.                                                             |
| `listPosts({ limit?, cursor? })`                                       | `{ posts, nextCursor }`             | Posts shared from your app, newest first. 20 a page, at most 50. Pass `nextCursor` as `cursor` for the next page; `null` means there is none. |
| `deletePost(postId)`                                                   |                                     | Deletes the person's own post.                                                                                                                |
| `react(postId)`                                                        | `{ reactionsCount, isReactedByMe }` |                                                                                                                                               |
| `undoReaction(postId)`                                                 | `{ reactionsCount, isReactedByMe }` |                                                                                                                                               |
| `reportPost(postId, reason)`                                           |                                     | `reason` is one of `REPORT_REASONS`.                                                                                                          |
| `listBlockedPeople()`                                                  | `{ people }`                        |                                                                                                                                               |
| `blockPerson(userId)`                                                  |                                     | Takes the `author.userId` of a post.                                                                                                          |
| `unblockPerson(userId)`                                                |                                     |                                                                                                                                               |
| `deleteMyData()`                                                       |                                     | Deletes what Ziririt keeps about the person.                                                                                                  |
| `createShareId()`                                                      | `string`                            | A new id for one milestone. Does not ask the server.                                                                                          |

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

`createZiriritClient` itself throws `invalid-request` for a `baseUrl` or `timeoutMs` that
is not valid.

## What your app must tell people

- **Before the first share:** the post is public. Everyone in Ziririt can read it and see
  the display name, not only people in your app. Share only when the person chooses to.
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
