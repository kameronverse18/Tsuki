# TSUKI streaming adapters

This folder contains the provider-neutral playback contract.

## Current state

The registry is intentionally empty. TSUKI does not yet have a licensed video
provider connected, so the app must not display fabricated servers, episodes,
audio tracks, subtitle tracks, or playback URLs.

## Adding a provider

Implement the `StreamingProvider` contract from `types.ts` and register the
adapter with `streamingProviders.register(adapter)` only after:

1. The provider has an official integration/API that permits the intended use.
2. TSUKI has the required licence or the user has authorised the provider's
   supported account connection.
3. The adapter can return stable AniList episode IDs and exact episode numbers.
4. Playback resolution returns the provider's permitted stream URL and real
   audio/subtitle track metadata.

## Matching and languages

`matching.ts` matches by AniList ID and episode number, plus season number
when supplied. It deliberately avoids fuzzy title-only matching.

Audio and subtitle languages use BCP-47 language tags. A provider is eligible
only when it advertises the language choices requested by the user.

A provider failure is isolated: other configured providers can still return
episode matches. Offline viewing must remain disabled unless the provider
explicitly reports that its licence permits it. TSUKI currently saves provider-approved progressive MP4 episodes into private app storage and exposes them in the Downloads library. HLS/DASH offline packages require a provider-specific offline API and are not treated as ordinary files.

## Native playback

The player screen uses Expo Video to play a URL returned by a registered,
authorised provider adapter. Native audio and subtitle tracks are read from
the loaded media source and presented dynamically; TSUKI does not assume a
fixed list of languages. HLS, DASH, and progressive MP4 sources are supported
by the shared playback contract, subject to platform and provider DRM support.

No provider adapter is bundled by default. Do not add scraped, unlicensed, or
access-control-bypassing hosts. A provider must explicitly permit TSUKI's
integration and playback use before it can be registered.


## OAuth account linking

Discord and MyAnimeList account linking uses their official OAuth 2.0 authorization-code flow with PKCE. Users only press the provider sign-in button; they do not enter account IDs, passwords, or client secrets.

Set these public build-time environment variables before building the app:

- `EXPO_PUBLIC_DISCORD_CLIENT_ID`
- `EXPO_PUBLIC_MAL_CLIENT_ID`

Register the app redirect URI `tsuki://oauth` with each OAuth application. These client IDs are public app identifiers; never put provider client secrets in the mobile app. After sign-in, TSUKI stores access tokens in the platform secure store and fetches the linked account's public profile.


## AniBee codebase transition

The TSUKI project is being prepared for a possible continuation from the AniBee codebase. The owner has discussed a handover conditional on TSUKI being completed and inspected; the transfer is not yet complete. Preserve the AniBee attribution in the repository README and retain a record of the written transfer terms. The transfer of AniBee source-code rights does not itself grant rights to third-party anime catalogues, video hosts, mirrors, embeds, or downloadable media; each host integration must be enabled only after its own written permission and technical API terms are confirmed.

TSUKI is an Expo/React Native TypeScript app. AniBee's Dart/Flutter resolvers cannot be copied into the Expo app unchanged; their provider-neutral models and permitted integration logic must be ported to TypeScript. Do not port encrypted-source extraction, secret-based URL signing, DRM circumvention, or access-control bypasses. Build each host adapter against its documented, authorised API.


## AniSkip, progress and account import

- `aniskip.ts` retrieves opening, ending and recap timestamps using the title's MyAnimeList ID. It supplies timing metadata only, not video.
- The player supports manual and automatic marker skipping, native picture-in-picture, audio/subtitle track selection, autoplay-next, and local resume positions.
- `progress.ts` stores per-title/per-episode playback positions locally. The home screen uses this data for Continue Watching.
- `malSync.ts` imports the signed-in user's MyAnimeList titles into the local TSUKI watchlist through the official MyAnimeList API and AniList ID mapping.
- `/backup` exports and restores TSUKI app/library settings. OAuth tokens and secrets are intentionally excluded.

These are app capabilities; they do not imply that any streaming server is connected. The provider registry remains empty until a licensed provider adapter is configured.
