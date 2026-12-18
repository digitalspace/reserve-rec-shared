# reserve-rec-shared

Shared Angular code for the reserve-rec public sites: day use (`bcgov/reserve-rec-public`) and backcountry (`bcgov/reserve-rec-backcountry`). Published to npm as `@digitalspace/reserve-rec-shared`.

Each feature is a secondary entry point. Each app passes in its offering; the library never checks which app it runs in.

| Import | Contents |
|---|---|
| `@digitalspace/reserve-rec-shared` | `Offering` type, `OFFERINGS` |
| `@digitalspace/reserve-rec-shared/waiting-room` | `provideWaitingRoom`, `WaitingRoomHost`, `ServerTimeService`, `WaitingRoomService`, `WaitingRoomGuard`, `AdmissionCountdownComponent`, `admissionCovers`, storage keys, Mode 2 queue key; the standalone waiting room page under `waiting-room/assets/` |

## Use

```sh
yarn add @digitalspace/reserve-rec-shared
```

```ts
// app.config.ts
import { provideWaitingRoom } from '@digitalspace/reserve-rec-shared/waiting-room';

export const appConfig: ApplicationConfig = {
  providers: [provideWaitingRoom({ offering: 'backcountry', host: BackcountryWaitingRoomHost })],
};
```

The host is a small class in the app that implements `WaitingRoomHost`: API calls, whether someone is signed in, the cart item held for a queue, the Cognito client id and the loading overlay. The app's `ApiService` passes each response body to `ServerTimeService.record()`.

The waiting room page (`waitingroom.html`, `.js`, `.css`) is static and runs outside Angular. Copy it next to `index.html` from the app's `angular.json`, and add a `waitingroom-config.js` that sets the offering; the page shows an error without it:

```json
{ "glob": "*", "input": "node_modules/@digitalspace/reserve-rec-shared/waiting-room/assets", "output": "/" }
```

```js
// src/waitingroom-config.js
window.WAITING_ROOM = { offering: 'backcountry' };
```

## Develop

```sh
yarn install
yarn lint
yarn test
yarn build         # to dist/reserve-rec-shared, then bundles the waiting room page with esbuild
yarn watch         # rebuild on change (the Angular code only; run yarn build for the page)
```

To try a change in an app before releasing, build here, run `npm pack` in `dist/reserve-rec-shared`, and `yarn add file:<path to the .tgz>` in the app (don't commit that). `yarn link` and `npm link` tend to break Angular builds.

## Release

1. Merge the changes to `main`.
2. Create a GitHub release with a new tag `vX.Y.Z`. Bump the major version for a breaking change.
3. Publishing the release runs `publish.yaml`, which tests, builds, sets the version from the tag and stages it on npm with provenance. It signs in through npm trusted publishing, so there is no npm token to keep.
4. A maintainer approves the staged version with 2FA, on the package's page on npmjs.com or with `npm stage approve <stage-id>` (`npm stage list @digitalspace/reserve-rec-shared` shows the id). Only then can the apps install it.

The release notes are the changelog; GitHub can generate them from the merged pull requests.
