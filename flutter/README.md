# TSUKI — Flutter migration

This directory is the Flutter application target. The original Expo app remains untouched while the migration is built and tested.

## Current migration checkpoint
- Flutter app entry point and TSUKI midnight theme.
- Live trending catalogue from the public AniList GraphQL API.
- Media Kit dependencies are declared for the player integration.
- Streaming resolvers, episode routing, authorised provider configuration and persistent offline downloads are **not integrated yet**.

## Run
```sh
cd flutter
flutter pub get
flutter run
```

Playback and downloads must only be enabled for providers that explicitly authorise TSUKI to access and store their media.
