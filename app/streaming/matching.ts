import type {
  EpisodeQuery,
  PlaybackPreferences,
  ProviderEpisode,
  StreamingProvider,
} from "./types";
import { streamingProviders } from "./registry";

export type EpisodeMatch = {
  provider: StreamingProvider;
  episode: ProviderEpisode;
};

/**
 * Require an exact AniList ID + episode match. If a season is supplied,
 * require that season too; do not silently pair similarly named episodes.
 */
export function isSameEpisode(
  query: EpisodeQuery,
  candidate: ProviderEpisode
): boolean {
  if (candidate.anilistId !== query.anilistId) return false;
  if (candidate.episodeNumber !== query.episodeNumber) return false;
  if (
    query.seasonNumber !== undefined &&
    candidate.seasonNumber !== query.seasonNumber
  ) {
    return false;
  }
  return true;
}

/** Search every configured provider and return exact episode matches. */
export async function findEpisodeMatches(
  query: EpisodeQuery
): Promise<EpisodeMatch[]> {
  const providers = streamingProviders.listConfigured();
  const results = await Promise.all(
    providers.map(async (provider) => {
      try {
        const episodes = await provider.searchEpisodes(query);
        return episodes
          .filter((episode) => isSameEpisode(query, episode))
          .map((episode) => ({ provider, episode }));
      } catch {
        // A failed provider must not prevent other providers from responding.
        return [];
      }
    })
  );

  return results.flat();
}

/** Check whether a source can satisfy the user's explicit language choices. */
export function supportsLanguagePreferences(
  episode: ProviderEpisode,
  preferences: PlaybackPreferences
): boolean {
  const audioMatches =
    !preferences.audioLanguage ||
    episode.audioLanguages.some(
      (language) =>
        language.toLowerCase() === preferences.audioLanguage!.toLowerCase()
    );

  const subtitleMatches =
    preferences.subtitleLanguage == null ||
    episode.subtitleLanguages.some(
      (language) =>
        language.toLowerCase() === preferences.subtitleLanguage!.toLowerCase()
    );

  return audioMatches && subtitleMatches;
}

/**
 * Keep only providers that offer the requested languages. Provider order is
 * preserved so the caller can apply the user's preferred-server ordering.
 */
export function filterMatchesByLanguages(
  matches: EpisodeMatch[],
  preferences: PlaybackPreferences
): EpisodeMatch[] {
  return matches.filter(({ episode }) =>
    supportsLanguagePreferences(episode, preferences)
  );
}
