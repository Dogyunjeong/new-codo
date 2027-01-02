# Ziririt partner service

Lets people who use another app, so far Woojoolearn, share posts in Ziririt without a Ziririt
account, and see and react to what others shared from there. That app calls it through
[`@ziririt/sdk`](../../packages/ziririt-sdk). The calls are described in
[`PartnerApi.type.mts`](../../packages/shared-types/src/partners/PartnerApi.type.mts).

- **Login:** each request brings the login token of the other app. The service checks it
  against Google's public keys. It stores neither the token nor the person's id in that app.
  `src/login.mts`
- **Ids:** those of profiles, journeys and posts are worked out from that login, so trying again
  never shares twice. They start with `wjl_`. `src/ids.mts`
- **Journeys:** each language has its own, such as "Learning Korean". A post that names a journey
  of the app's goes there instead. The first post in a journey sets its title and category, and
  all later ones get the same. `src/sharedDocuments.mts`
- **Community:** every journey is in the one of the app, from
  [`PARTNER_APPS`](../../packages/shared-types/src/communities/PartnerApp.type.mts), and each post
  says the same as its journey. A request cannot set it. A journey from before there were
  communities gets one with its next post.
- **Languages:** `ko` and `ko-KR` are two different ones. Filters find only the code that the app
  sent, and Ziririt's page for the app only offers those in `PARTNER_APPS`. So an app has to send
  `ko`, not `ko-KR`.
- **Filters:** `learningLanguage`, `kind` and `author` go together in any mix, but `tag` only with
  `learningLanguage`. Each other mix with `tag` would need an index of its own.
  `src/listRequest.mts`
- **Checks:** a field or filter that the contract does not have is refused. Otherwise a misspelled
  filter would give everything. `src/requestFields.mts`
- **Data:** it writes to the Firestore of Ziririt past `firestore.rules`, so what people may see
  and do is decided here. What it stores is described in
  [the data layer](../../plans/mobile-rebuild/data-layer.md#steps-from-partner-apps). All of a
  post is public, its kind, tags, data and community included.

## Settings

Environment variables, read in `src/config.mts`. The service does not start without the first two.

| Name                             |                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ZIRIRIT_PROJECT_ID`             | The Firebase project that everything is stored in.                                                                                                |
| `WOOJOOLEARN_PROJECT_ID`         | The Firebase project whose users may come in.                                                                                                     |
| `PORT`                           | Optional, 4105 by default.                                                                                                                        |
| `GOOGLE_APPLICATION_CREDENTIALS` | The path of a key file for Ziririt's Firestore. Not needed on Google Cloud, which knows the service account, or with the emulator.                |
| `FIRESTORE_EMULATOR_HOST`        | Only on your computer: uses the Firestore emulator there.                                                                                         |
| `ALLOW_UNSIGNED_TOKENS`          | Only on your computer: `true` lets in the tokens of the Auth emulator, which anybody can make. Works only with the emulator and `demo-` projects. |

## Run it on your computer

Start the emulators from the root of the repo, then the service:

```sh
firebase emulators:start --project demo-ziririt --only auth,firestore,storage

cd backend/ziririt-partner-service
ZIRIRIT_PROJECT_ID=demo-ziririt \
WOOJOOLEARN_PROJECT_ID=demo-woojoolearn \
FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 \
ALLOW_UNSIGNED_TOKENS=true \
yarn dev
```

`http://localhost:4105/health` answers `{"status":"healthy"}`. For real Woojoolearn logins, name
the real Woojoolearn project and leave out `ALLOW_UNSIGNED_TOKENS`. What they share still goes to
the emulator.

```sh
yarn typecheck
yarn build
yarn test    # needs the Firestore emulator; FIRESTORE_EMULATOR_PORT when it is not on 8085
```

## Going live

1. `firestore.rules` and `firestore.indexes.json` must be live first, in the order of
   [the data layer](../../plans/mobile-rebuild/data-layer.md#before-a-live-deploy). Without the
   rules, apps could fake posts of Woojoolearn. Without the indexes, the list or its filters fail.
   The emulator needs none, so try each filter, and each mix that is allowed, when the indexes are
   built.
2. Make a service account in Ziririt's project with the role Cloud Datastore User, and nothing
   else. Woojoolearn's project needs no access.
3. Build the image from the root of the repo:
   `docker build -f backend/Dockerfile.prod --build-arg BUILD_CONTEXT=backend/ziririt-partner-service .`
4. Put HTTPS and a limit of requests per person or address in front of it. It has neither.
5. Let it reach `firestore.googleapis.com` and `www.googleapis.com`, where the login keys are.
6. Decide who reads `reports/`: reports from Woojoolearn arrive there, like those from the app.
7. Run `yarn finish-deletions` every hour or so, in the same image and with the same settings.
   When the deletion of somebody's data breaks off, they can share nothing until it is finished.
   Asking again finishes it. This command does so for everyone whose deletion began more than an
   hour ago. It ends with status 1 when it could not finish one, and tries that one again the
   next time. Nothing starts it yet, so until it has a schedule, run it by hand now and then.

## Reading the log

It never names people or shows what they wrote. Errors appear with their type, code and place,
but without their message, because that can hold both.

| In the log                              | Meaning                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Login refused`                         | `reason` tells why. `(aud)` or `other project`: the token is from another Firebase project. |
| `Request failed` with code 9            | Most likely an index is missing.                                                            |
| `Request failed` with code 7            | The service account may not use Firestore.                                                  |
| `Request failed` with code 10           | Too many people changed the same post at once. Trying again works.                          |
| `Request failed` with code `ECONNRESET` | A phone lost its connection while it was sending. Nothing to do.                            |
| `ForeignDocumentError`                  | Somebody else has an id that only this service may make. Check that the rules are live.     |
| `A deletion could not be finished`      | From `yarn finish-deletions`. Look into it when it comes back every time.                   |
