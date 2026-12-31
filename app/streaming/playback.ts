import type {
  EpisodeQuery,
  PlaybackPreferences,
  PlaybackSource,
} from "./types";
import { findEpisodeMatches, filterMatchesByLanguages } from "./matching";

/**
 * Try every exact episode match in order. A provider that is offline, lacks
 * the requested language, or cannot resolve playback is skipped safely.
 */
export async function resolveEpisodePlayback(
  query: EpisodeQuery,
  preferences: PlaybackPreferences,
  preferredProviderIds: string[] = []
): Promise<PlaybackSource | null> {
  const matches = await findEpisodeMatches(query);
  const eligible = filterMatchesByLanguages(matches, preferences);
  const preferred = new Map(
    preferredProviderIds.map((id, index) => [id.toLowerCase(), index])
  );

  eligible.sort((a, b) => {
    const ai = preferred.get(a.provider.id.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    const bi = preferred.get(b.provider.id.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    return ai - bi;
  });

  for (const match of eligible) {
    try {
      const source = await match.provider.resolvePlayback(
        match.episode,
        preferences
      );
      if (source?.url) return source;
    } catch {
      // Continue to the next authorised provider.
    }
  }

  return null;
}
