import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? "TSUKI",
  slug: config.slug ?? "tsuki",
  extra: {
    ...config.extra,
    // Public OAuth client IDs belong to the app build, not to each user.
    discordClientId: process.env.EXPO_PUBLIC_DISCORD_CLIENT_ID ?? "",
    malClientId: process.env.EXPO_PUBLIC_MAL_CLIENT_ID ?? "",
  },
});
