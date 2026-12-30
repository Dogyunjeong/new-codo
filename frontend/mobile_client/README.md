# HeroJourney mobile app

The Expo (React Native) app, for iOS, Android and the web. It talks to Firebase directly
through `packages/shared-api-controllers`.

## Start it

Run these from the repo root. `yarn install` comes first, once.

In the browser, against the local Firebase emulators (no keys needed):

```bash
firebase emulators:start --project demo-ziririt --only auth,firestore,storage
node scripts/firestore/seed.mjs            # after every emulator start: data is not kept
yarn workspace mobile_client web:emulator  # http://localhost:8090
```

Sign in as `jamie@example.com` with `password123`.

On a phone or simulator the app needs a development build, because Expo Go lacks its native modules:

```bash
yarn workspace mobile_client ios      # or: android
yarn workspace mobile_client start    # later, with the build installed
```

After a change to the native packages, run `pod install` in `ios/` and make a new build.
Keep `query-string` 7 in `package.json`, although no file here imports it: Expo Router uses it without
declaring it, and links break when it finds the newer version that `shared-utils` brings.
If Metro serves old code, start it with `yarn workspace mobile_client start --clear`.

`.env.emulator.example` shows how to use the emulators with every start command. Without them,
the Firebase project comes from the `EXPO_PUBLIC_*` values that `src/config/environment.ts` reads.

## Check it

```bash
yarn workspace mobile_client typecheck
yarn workspace mobile_client lint
cd frontend/mobile_client && npx vitest run    # unit tests
yarn workspace mobile_client e2e:web           # browser tests, needs the emulators
yarn workspace mobile_client e2e:test:ios      # Detox, after e2e:build:ios
```

## Where things are

- `app/`: the routes, one small file per screen
- `src/screens`, `src/components`: what the routes show
- `src/hooks`: the state and behaviour of the screens
- `src/services`: signing in, and access to the data
- `src/i18n`: every text of the app
- `e2e_test`: browser tests (`web`) and phone tests (`detox`)
