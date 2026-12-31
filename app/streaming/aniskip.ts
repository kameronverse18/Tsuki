/**
 * AniSkip opening/ending/recap timestamps.
 * AniSkip identifies anime using MyAnimeList IDs, so callers should pass
 * the AniList media object idMal value. This provides timing metadata only;
 * it does not provide or resolve video streams.
 */
export type AniSkipType = "op" | "ed" | "mixed-op" | "mixed-ed" | "recap";

export type AniSkipInterval = { startTime: number; endTime: number };

export type AniSkipResult = {
  interval: AniSkipInterval;
  skipType: AniSkipType;
  skipId: string;
  episodeLength: number;
};

export type AniSkipResponse = { found: boolean; results: AniSkipResult[]; statusCode?: number; message?: string };

const API = "https://api.aniskip.com/v2";

export async function fetchAniSkipTimes(options: {
  malId: number;
  episodeNumber: number;
  episodeLength?: number;
  types?: AniSkipType[];
}): Promise<AniSkipResult[]> {
  const { malId, episodeNumber } = options;
  if (!Number.isInteger(malId) || malId <= 0) return [];
  if (!Number.isFinite(episodeNumber) || episodeNumber < 0) return [];

  const params = new URLSearchParams();
  for (const type of options.types ?? ["op", "ed", "mixed-op", "mixed-ed", "recap"]) params.append("types", type);
  const length = options.episodeLength && options.episodeLength > 0 ? options.episodeLength.toFixed(3) : "0";
  params.set("episodeLength", length);

  const url = `${API}/skip-times/${malId}/${episodeNumber}?${params.toString()}`;
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`AniSkip request failed (${response.status})`);

  const data = (await response.json()) as AniSkipResponse;
  if (!data.found || !Array.isArray(data.results)) return [];
  return data.results.filter((item) => Number.isFinite(item.interval?.startTime) && Number.isFinite(item.interval?.endTime) && item.interval.startTime >= 0 && item.interval.endTime > item.interval.startTime);
}
