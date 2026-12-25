# Tsuki

A clean, minimal anime streaming app fork built from the uploaded AniBee Flutter project.
The current pass focuses on preserving the existing streaming stack while improving
offline downloads and applying the first Tsuki identity.

## Current work

- Downloads are presented as **anime → season → episodes**, with episode ordering.
- Existing download keys and file paths are retained to avoid breaking already-saved media.
- New download records can retain season metadata. Older records without season metadata
  are treated as Season 1 because their original season cannot be inferred reliably.
- The first TSUKI identity is applied to the iOS display name, bundled logo, app icon,
  splash screen, lock screen, home header, and user-facing backup text.
- The selected mark is a simple white crescent on a near-black background.

## Build

The project is a Flutter iOS app. The existing GitHub Actions workflow is in
`.github/workflows/ios.yml`. Configure your own repository and signing workflow
before publishing or distributing builds.

## Before publishing

1. Set `repositorySlug` in `lib/services/update_service.dart` to your GitHub
   `OWNER/REPOSITORY` so in-app update checks use your releases. They are disabled
   while the placeholder is present.
2. Set your own iOS bundle identifier in Xcode project settings and verify your
   provisioning/signing configuration. The current `com.toji.anibee` identifier
   is intentionally unchanged in this first pass to avoid breaking existing
   sideloading/provisioning setups.
3. Replace the placeholder GitHub/community links in Settings once your links exist.
4. Run `flutter pub get`, `dart format`, `flutter analyze`, and your iOS CI build.

## Compatibility notes

The Dart package name, native OAuth URL scheme, torrent method channel, storage
keys, provider IDs, and backend endpoints remain unchanged for compatibility.
The provider remote-config feature is disabled in the inherited code; the bundled
`assets/providers.json` remains the active fallback.
