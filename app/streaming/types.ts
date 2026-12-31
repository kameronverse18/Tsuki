/**
 * Shared contracts for authorised TSUKI streaming integrations.
 *
 * Providers must expose only playback sources they are permitted to deliver
 * to TSUKI. Catalogue metadata (for example AniList) is not a video provider.
 */

export type LanguageTag = string; // BCP-47, e.g. "en", "ja", "pt-BR"

export type StreamFormat =
  | "application/vnd.apple.mpegurl"
  | "application/dash+xml"
  | "video/mp4";

export type EpisodeQuery = {
  anilistId: number;
  title: string;
  episodeNumber: number;
  seasonNumber?: number;
};

export type ProviderEpisode = {
  providerId: string;
  providerEpisodeId: string;
  anilistId: number;
  episodeNumber: number;
  seasonNumber?: number;
  title?: string;
  audioLanguages: LanguageTag[];
  subtitleLanguages: LanguageTag[];
};

export type AudioTrack = {
  id: string;
  language: LanguageTag;
  label: string;
  isDefault?: boolean;
};

export type SubtitleTrack = {
  id: string;
  language: LanguageTag;
  label: string;
  isDefault?: boolean;
  format?: "vtt" | "srt" | "ass" | "unknown";
};

export type PlaybackPreferences = {
  audioLanguage?: LanguageTag;
  subtitleLanguage?: LanguageTag | null;
};

export type PlaybackSource = {
  providerId: string;
  providerName: string;
  url: string;
  format: StreamFormat;
  audioTracks: AudioTrack[];
  subtitleTracks: SubtitleTrack[];
  expiresAt?: string;
  /** True only when the provider explicitly permits offline storage. */
  offlineAllowed: boolean;
};

export type StreamingProvider = {
  id: string;
  name: string;
  /** "licensed" means TSUKI has a provider agreement; "account" means the
   * user has authorised access through a provider-supported integration. */
  access: "licensed" | "account";
  isConfigured(): boolean;
  searchEpisodes(query: EpisodeQuery): Promise<ProviderEpisode[]>;
  resolvePlayback(
    episode: ProviderEpisode,
    preferences: PlaybackPreferences
  ): Promise<PlaybackSource | null>;
};
