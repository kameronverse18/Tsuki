# ☾ TSUKI

TSUKI is being migrated from the original Expo prototype to Flutter, using its existing midnight-moon visual direction and the AniBee project as the authorised reference for the streaming-engine migration.

## Current development branch

Work is happening on **`flutter-migration`** so the existing `main` branch remains untouched.

The new Flutter application is in [`flutter/`](flutter/):
- Flutter app entry point and TSUKI theme
- Live trending anime catalogue from AniList
- Media Kit dependencies prepared for native playback
- Initial widget test
- GitHub Actions workflow for an unsigned iOS build

## Not ready yet

The real AniBee episode resolvers, provider routing, player controls, Sub/Dub switching and persistent offline download manager still need to be ported, integrated and tested. A successful catalogue screen is not proof that streaming works. Playback and downloads will only be enabled for providers that explicitly authorise TSUKI to use their services and media.

## Build

Open **Actions → TSUKI Flutter iOS build → Run workflow** on the `flutter-migration` branch. The workflow will run the Flutter test suite and, if successful, publish an unsigned IPA artifact. An unsigned IPA still needs signing before normal installation on an iPhone.

## Attribution

Streaming-engine migration reference and source project: **AniBee**, by [sezkc16](https://github.com/sezkc16/anibee). Reuse of the AniBee project source was authorised by its owner; provider/media permissions remain separate and must be obtained from each relevant provider.
