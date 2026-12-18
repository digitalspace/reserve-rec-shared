# reserve-rec-shared

Shared Angular code for the reserve-rec public sites: day use (`bcgov/reserve-rec-public`) and backcountry (`bcgov/reserve-rec-backcountry`). Published to npm as `@digitalspace/reserve-rec-shared`.

Each feature is a secondary entry point. Each app passes in its offering; the library never checks which app it runs in.

| Import | Contents |
|---|---|
| `@digitalspace/reserve-rec-shared` | `Offering` type |
| `@digitalspace/reserve-rec-shared/waiting-room` | `provideWaitingRoom`, storage keys, Mode 2 queue key |

## Use

```sh
yarn add @digitalspace/reserve-rec-shared
```

```ts
// app.config.ts
import { provideWaitingRoom } from '@digitalspace/reserve-rec-shared/waiting-room';

export const appConfig: ApplicationConfig = {
  providers: [provideWaitingRoom({ offering: 'backcountry' })],
};
```

## Develop

```sh
yarn install
yarn lint
yarn test
yarn build         # to dist/reserve-rec-shared
yarn watch         # rebuild on change
```

To try a change in an app before releasing, build here, run `npm pack` in `dist/reserve-rec-shared`, and `yarn add file:<path to the .tgz>` in the app (don't commit that). `yarn link` and `npm link` tend to break Angular builds.

## Release

1. Merge the changes to `main`.
2. Create a GitHub release with a new tag `vX.Y.Z`. Bump the major version for a breaking change.
3. Publishing the release runs `publish.yaml`, which tests, builds, sets the version from the tag and stages it on npm with provenance. It signs in through npm trusted publishing, so there is no npm token to keep.
4. A maintainer approves the staged version with 2FA, on the package's page on npmjs.com or with `npm stage approve <stage-id>` (`npm stage list @digitalspace/reserve-rec-shared` shows the id). Only then can the apps install it.

The release notes are the changelog; GitHub can generate them from the merged pull requests.
