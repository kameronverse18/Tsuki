# TSUKI reference porting notes

This document tracks the external Dart/Flutter examples reviewed while developing TSUKI. These are **reference notes, not app integrations**. TSUKI is an Expo/React Native TypeScript app; copying the Dart files into the application would not make them run and could break the build.

## Reusable features identified

| Reference | Reusable ideas for TSUKI | Status / notes |
|---|---|---|
| AniKage resolver | Provider-neutral catalogue metadata, AniList identity matching, episode/server metadata, language labels | Reuse only with an authorised provider API. Do not use encrypted-source extraction or third-party embed bypasses. Reject ambiguous title matches rather than selecting the first result. |
| AniList service | GraphQL search, media details, season relations, list sync, caching, retry/backoff, diagnostics | TSUKI already has AniList-powered discovery. Compare before adding duplicate functionality. AniList is metadata/list data, not a video source. |
| AnimeSalt resolver | Season/episode catalogue structure and explicit language availability | Catalogue ideas only; do not reproduce encrypted player extraction or decryption-service flow. |
| AnimeSama resolver | Season grouping, language availability, quality labels, resilient error handling | Metadata/UI ideas only; do not reproduce third-party player extraction or script-unpacking flows. |
| AniSkip service | OP/ED/recap skip intervals | TSUKI already has an AniSkip integration; avoid duplicating it. |
| AniSuge resolver | Season-aware matching, episode numbering, server metadata, fallback structure | Reuse architecture only with permitted provider endpoints; no encrypted stream extraction. |
| Backup service | Versioned JSON backup of watchlists, progress, settings and metadata | Strong candidate for a TypeScript implementation. Never include credentials, PINs, or downloaded media. Validate imports and confirm before overwriting. |
| Cast relay | HLS playlist parsing and an authenticated local relay concept | Only for providers that explicitly permit proxying. Enforce host allowlists, URL validation, authentication, and strict request limits; never use it to evade referer or access restrictions. |
| Google Cast service | Cast device discovery, connection state, remote controls, media metadata and playback handoff | Candidate for a React Native-compatible Cast module. Test on real devices; subtitle and custom-header support vary by receiver. |
| TorBox / Real-Debrid service | Secure account connection, account checks, progress, cancellation, timeouts | Integrate only through supported APIs and for content the user is authorised to access. Do not add unauthorised torrent-index sourcing. Store credentials securely. |
| Download service | Download queue, pause/resume/cancel/retry, progress/speed, Wi-Fi-only preference, persistent records, subtitle handling | Candidate for a native/Expo implementation only when the provider explicitly permits offline downloads. Do not bypass DRM. Validate range responses and downloaded content. |
| Error log | Last-error capture, bounded stack traces, persistence, copyable diagnostics | Straightforward TypeScript/Expo adaptation. Keep logging best-effort and avoid storing secrets or personal data. |
| Kitsu episode metadata | AniList-to-Kitsu mapping, real episode titles, synopsis, air date, thumbnail, duration, pagination and cache | Strong candidate for improving episode detail cards. Keep missing fields null; never fabricate episode metadata. |
| Miruro resolver | Generic stream result model, subtitle parsing, HLS variant parsing, provider fallback concepts | Reuse only the generic data model and permitted HLS parsing. Do not port AES decryption, secret-based URL signing, or restricted embed extraction. |

## Implementation priorities

1. **Episode metadata:** add a Kitsu-backed metadata adapter with strict AniList-ID mapping, pagination, caching, timeouts, and neutral placeholders when data is missing.
2. **Diagnostics:** add a best-effort last-error store and a copyable diagnostics view in Settings/About. Bound output and redact credentials/tokens.
3. **Backup:** implement a versioned, validated JSON export/import for user data and preferences, excluding secrets and media files.
4. **Downloads:** design a provider-gated download manager around TSUKI's existing `PlaybackSource.offlineAllowed` contract. No download may start unless the authorised provider explicitly permits it.
5. **Casting:** evaluate a maintained React Native Cast library and implement device state/remote controls behind a platform abstraction.
6. **Provider adapters:** add only official or otherwise authorised provider integrations. Keep the existing provider-neutral registry and exact episode matching.

## TSUKI integration constraints

- The app is TypeScript/Expo; Dart, Flutter widgets, `SharedPreferences`, `dart:io`, and Flutter-only player APIs cannot be dropped into the app.
- Keep provider adapters behind `app/streaming/types.ts` and `app/streaming/registry.ts`.
- Use exact AniList IDs and season/episode identity where available. Do not silently fall back to the first search result.
- Treat remote URLs, redirects, headers, and playlist references as untrusted input. Apply HTTPS/host allowlists and prevent arbitrary local-network requests.
- Never commit API tokens, debrid keys, OAuth credentials, encryption keys, or other secrets.
- Metadata, skip markers, casting, and downloads are separate capabilities; none of them creates a playable video source by itself.
- Do not claim a provider is connected until an authorised adapter is implemented, configured, and tested.

## Review inventory

Fourteen distinct reference files have been reviewed so far. AniSuge was pasted twice and is counted once. More references can be appended as they are reviewed.
