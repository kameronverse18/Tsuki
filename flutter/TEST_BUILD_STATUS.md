# TSUKI Flutter test build

This directory is the in-progress Flutter/Dart migration target. The existing Expo app remains intact on this branch.

## Included in this test scaffold

- Flutter app entry point and dark TSUKI theme.
- Provider-neutral episode request and resolved-stream models.
- Streaming provider interface and registry.
- Native Flutter video player accepting direct HTTPS HLS (.m3u8) and MP4 URLs.
- Automated Dart analysis, unit tests and unsigned iOS build workflow.

## Not yet included

- The complete owner-supplied resolver/service source files.
- Live provider registration and end-to-end episode resolution.
- Verified playback against real provider accounts/content.
- Production-ready iOS platform project and signed IPA.

The iOS workflow generates the iOS platform project in its temporary CI checkout, analyzes and tests the Dart code, builds an unsigned iOS app and uploads the app bundle as an artifact. A successful build is not proof that provider streaming is integrated.

## Provider integration requirements

Keep original owner-supplied source files intact wherever possible. Add adapters that implement StreamingProvider, map the app's AniList identity and episode number to the provider's episode query, and return a ResolvedStream only when the provider authorises playback. Preserve provider headers, subtitle tracks, variants and explicit offline permission. Do not enable offline downloads unless the source explicitly permits them.

## Test checklist for reviewers

- [ ] App launches on an iOS device.
- [ ] Direct HTTPS HLS and MP4 test streams play.
- [ ] Episode identity and season matching are correct.
- [ ] Provider fallback works without hiding provider errors.
- [ ] Subtitle selection and audio/language selection work.
- [ ] Downloads are blocked unless offlineAllowed is true.
- [ ] No API tokens or provider secrets are committed.
