# ☾ TSUKI

A premium anime discovery and playback app built with Expo and React Native.

## Working foundation

- AniList-powered anime discovery, search, seasonal browsing and title details.
- MyAnimeList OAuth account linking and watchlist import into TSUKI.
- Discord OAuth account linking.
- Native video player with picture-in-picture, fullscreen and selectable audio/subtitle tracks supplied by the media source.
- Provider-neutral multi-server registry, exact AniList episode matching, language filtering and fallback between configured authorised providers.
- AniSkip opening, ending and recap markers, including automatic and manual skip controls.
- Local episode watch progress, resume position, Continue Watching shelf and autoplay next episode.
- Theme, profile banner, avatar frame and badge customisation.
- Local backup and restore for TSUKI library/settings. Account tokens are excluded.
- Offline downloads are reserved for providers whose integration and licence explicitly permit downloads.

## Streaming provider status

The app has a provider adapter contract, but the registry is empty by default. No video provider is currently connected. AniList and AniSkip provide metadata/timing information, not anime video streams.

A provider can be registered only when it supplies an official integration and TSUKI has the required licence or supported account authorisation. No scraped, unlicensed or access-control-bypassing stream hosts are bundled.

## Build configuration

Set these public OAuth application IDs as build-time environment variables:

- `EXPO_PUBLIC_DISCORD_CLIENT_ID`
- `EXPO_PUBLIC_MAL_CLIENT_ID`

Register the app redirect URI `tsuki://oauth` with each OAuth application. Do not put client secrets in the mobile app.

## Run locally

```bash
npm install
npx expo start
```

## Notes

## Credits and permission

TSUKI incorporates code and technical contributions from [AniBee](https://github.com/sezkc16/anibee), with explicit permission from the AniBee project owner. The original project and its owner retain credit for their contributions. TSUKI's adaptations and original work remain part of TSUKI.
