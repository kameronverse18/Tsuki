import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView, type AudioTrack, type SubtitleTrack } from "expo-video";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchAniSkipTimes, type AniSkipResult } from "../streaming/aniskip";
import { getWatchProgress, loadWatchProgress, saveWatchProgress } from "../streaming/progress";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { fetchAnimeById, animeTitle } from "../anime";
import type { Anime } from "../anime";
import { useTSUKITheme } from "../theme";
import { streamingProviders } from "../streaming/registry";
import { resolveEpisodePlayback } from "../streaming/playback";
import { ManualStreamInput } from "../components/ManualStreamInput";
import type { PlaybackPreferences, PlaybackSource } from "../streaming/types";
import { downloadEpisode } from "../streaming/downloads";

function Choice({ label, selected, onPress, accent }: {
  label: string; selected: boolean; onPress: () => void; accent: string;
}) {
  return (
    <Pressable onPress={onPress} style={[
      styles.choice,
      selected && { borderColor: accent, backgroundColor: accent + "20" },
    ]}>
      <Text style={[styles.choiceText, selected && { color: accent }]}>{label}</Text>
    </Pressable>
  );
}

function trackLabel(track: AudioTrack | SubtitleTrack, index: number) {
  return track.label || track.language || `Track ${index + 1}`;
}

export default function PlayerScreen() {
  const { id, episode: episodeParam, offline } = useLocalSearchParams<{ id: string; episode?: string; offline?: string }>();
  const { theme } = useTSUKITheme();
  const [anime, setAnime] = useState<Anime | null>(null);
  const [loadingAnime, setLoadingAnime] = useState(true);
  const [episode, setEpisode] = useState(() => Math.max(1, Number(episodeParam) || 1));
  const [audioLanguage, setAudioLanguage] = useState("");
  const [subtitleLanguage, setSubtitleLanguage] = useState("");
  const [source, setSource] = useState<PlaybackSource | null>(null);
  const [resolving, setResolving] = useState(false);
  const [playerStatus, setPlayerStatus] = useState("idle");
  const [playerError, setPlayerError] = useState("");
  const [downloadState, setDownloadState] = useState<"idle" | "downloading" | "saved">("idle");
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([]);
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrack[]>([]);
  const [selectedAudio, setSelectedAudio] = useState<string | null>(null);
  const [selectedSubtitle, setSelectedSubtitle] = useState<string | null>(null);
  const [skipTimes, setSkipTimes] = useState<AniSkipResult[]>([]);
  const [autoSkip, setAutoSkip] = useState(true);
  const [autoNext, setAutoNext] = useState(true);
  const [skipMessage, setSkipMessage] = useState("");
  const [autoResolveNext, setAutoResolveNext] = useState(false);
  const lastSavedSecond = useRef(0);
  const lastAutoSkipped = useRef<string | null>(null);
  const providers = useMemo(() => streamingProviders.listConfigured(), []);
  const accent = theme.accent;

  const player = useVideoPlayer(null, (instance) => {
    instance.timeUpdateEventInterval = 1;
  });

  const preferences: PlaybackPreferences = useMemo(() => ({
    audioLanguage: audioLanguage || undefined,
    subtitleLanguage: subtitleLanguage || null,
  }), [audioLanguage, subtitleLanguage]);

  useEffect(() => {
    let live = true;
    setLoadingAnime(true);
    fetchAnimeById(Number(id))
      .then(async (value) => {
        if (!live) return;
        setAnime(value);
        if (value) {
          const history = await getWatchProgress();
          const latest = history.find((item) => item.animeId === value.id && item.position > 30);
          if (live && latest && !episodeParam) setEpisode(latest.episodeNumber);
        }
      })
      .catch(() => { if (live) setPlayerError("Could not load anime details."); })
      .finally(() => { if (live) setLoadingAnime(false); });
    return () => { live = false; };
  }, [id]);

  useEffect(() => {
    const statusSub = player.addListener("statusChange", ({ status, error }) => {
      setPlayerStatus(status);
      setPlayerError(error?.message || "");
    });
    const sourceSub = player.addListener("sourceLoad", ({ availableAudioTracks, availableSubtitleTracks }) => {
      setAudioTracks(availableAudioTracks || []);
      setSubtitleTracks(availableSubtitleTracks || []);
      const audio = availableAudioTracks?.[0];
      setSelectedAudio(audio ? String(audio.id ?? audio.language ?? audio.label) : null);
      setSelectedSubtitle(null);
      if (anime) {
        void loadWatchProgress(anime.id, episode).then((progress) => {
          if (progress && progress.position > 15 && (!progress.duration || progress.position < progress.duration - 30)) {
            player.currentTime = progress.position;
          }
        }).catch(() => undefined);
      }
    });
    const audioSub = player.addListener("availableAudioTracksChange", ({ availableAudioTracks }) => {
      setAudioTracks(availableAudioTracks);
    });
    const subtitleSub = player.addListener("availableSubtitleTracksChange", ({ availableSubtitleTracks }) => {
      setSubtitleTracks(availableSubtitleTracks);
    });
    return () => {
      statusSub.remove();
      sourceSub.remove();
      audioSub.remove();
      subtitleSub.remove();
    };
  }, [player, anime, episode]);

  useEffect(() => {
    let live = true;
    if (!source) {
      player.pause();
      player.replace(null);
      setAudioTracks([]);
      setSubtitleTracks([]);
      setSelectedAudio(null);
      setSelectedSubtitle(null);
      setPlayerStatus("idle");
      return;
    }
    setPlayerError("");
    setPlayerStatus("loading");
    const contentType = source.format === "application/vnd.apple.mpegurl"
      ? "hls"
      : source.format === "application/dash+xml" ? "dash" : "progressive";
    try {
      player.replace({ uri: source.url, contentType });
      player.play();
    } catch (error) {
      if (live) {
        setPlayerStatus("error");
        setPlayerError(error instanceof Error ? error.message : "Could not start video playback.");
      }
    }
    return () => { live = false; };
  }, [source, player]);

  useEffect(() => {
    let active = true;
    setSkipTimes([]);
    setSkipMessage("");
    lastAutoSkipped.current = null;
    if (anime?.idMal) {
      fetchAniSkipTimes({ malId: anime.idMal, episodeNumber: episode })
        .then((items) => { if (active) setSkipTimes(items); })
        .catch(() => { if (active) setSkipMessage("Skip markers unavailable for this episode."); });
    }
    return () => { active = false; };
  }, [anime?.idMal, episode]);

  useEffect(() => {
    const timeSub = player.addListener("timeUpdate", ({ currentTime }) => {
      if (source && anime && source.providerId !== "tsuki-player-test") {
        const second = Math.floor(currentTime);
        if (second >= 0 && second - lastSavedSecond.current >= 10) {
          lastSavedSecond.current = second;
          void saveWatchProgress({ animeId: anime.id, episodeNumber: episode, position: currentTime, duration: player.duration || 0, updatedAt: new Date().toISOString() }).catch(() => undefined);
        }
      }
      if (autoSkip) {
        const activeInterval = skipTimes.find((item) => currentTime >= item.interval.startTime && currentTime < item.interval.endTime);
        if (activeInterval && lastAutoSkipped.current !== activeInterval.skipId) {
          lastAutoSkipped.current = activeInterval.skipId;
          player.currentTime = activeInterval.interval.endTime;
          setSkipMessage(activeInterval.skipType.toUpperCase().replace("MIXED-", "") + " skipped");
        }
      }
    });
    const endSub = player.addListener("playToEnd", () => {
      if (autoNext && source?.providerId !== "tsuki-player-test" && anime && (anime.episodes == null || episode < anime.episodes)) {
        setEpisode((value) => value + 1);
        setAutoResolveNext(true);
      }
    });
    return () => { timeSub.remove(); endSub.remove(); };
  }, [player, source, anime, episode, autoSkip, autoNext, skipTimes]);

  const playTestClip = useCallback(() => {
    setPlayerError("");
    setSource({
      providerId: "tsuki-player-test",
      providerName: "TSUKI sample player test",
      url: "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      format: "video/mp4",
      audioTracks: [],
      subtitleTracks: [],
      offlineAllowed: false,
    });
  }, []);

  const findSource = useCallback(async () => {
    if (!anime) return;
    setResolving(true);
    setSource(null);
    setPlayerError("");
    try {
      const resolved = await resolveEpisodePlayback({
        anilistId: anime.id,
        title: animeTitle(anime),
        episodeNumber: episode,
      }, preferences);
      if (resolved) {
        setSource(resolved);
      } else {
        setPlayerError(providers.length === 0
          ? "No authorised streaming provider is connected yet."
          : "No provider has this episode in the selected language. Try Auto or another language.");
      }
    } catch {
      setPlayerError("Could not check streaming providers. Please try again.");
    } finally {
      setResolving(false);
    }
  }, [anime, episode, preferences, providers.length]);

  useEffect(() => {
    setSource(null);
    setDownloadState("idle");
    lastSavedSecond.current = 0;
  }, [episode, audioLanguage, subtitleLanguage]);

  useEffect(() => {
    if (typeof offline === "string" && offline.startsWith("file://")) {
      setSource({ providerId: "tsuki-offline", providerName: "TSUKI Offline Library", url: offline,
        format: "video/mp4", audioTracks: [], subtitleTracks: [], offlineAllowed: false });
    }
  }, [offline]);

  useEffect(() => {
    if (autoResolveNext && anime) {
      setAutoResolveNext(false);
      void findSource();
    }
  }, [autoResolveNext, anime, findSource]);

  const skipCurrentMarker = () => {
    const current = player.currentTime;
    const marker = skipTimes.find((item) => current >= item.interval.startTime && current < item.interval.endTime)
      ?? skipTimes.find((item) => item.interval.startTime > current);
    if (!marker) return;
    player.currentTime = marker.interval.endTime;
    lastAutoSkipped.current = marker.skipId;
    setSkipMessage(marker.skipType.toUpperCase().replace("MIXED-", "") + " skipped");
  };

  const selectAudioTrack = (track: AudioTrack) => {
    player.audioTrack = track;
    setSelectedAudio(String(track.id ?? track.language ?? track.label));
  };
  const selectSubtitleTrack = (track: SubtitleTrack | null) => {
    player.subtitleTrack = track;
    setSelectedSubtitle(track ? String(track.id ?? track.language ?? track.label) : null);
  };
  const trackKey = (track: AudioTrack | SubtitleTrack) => String(track.id ?? track.language ?? track.label);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" color={accent} size={22} />
          <Text style={[styles.backText, { color: accent }]}>Anime details</Text>
        </Pressable>
        <Text style={styles.brand}>☾ TSUKI PLAYER</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.videoPanel}>
          {source ? (
            <VideoView
              style={styles.video}
              player={player}
              contentFit="contain"
              nativeControls
              allowsFullscreen
              allowsPictureInPicture
            />
          ) : (
            <View style={styles.videoPlaceholder}>
              <Ionicons name="play-circle-outline" color={accent} size={62} />
              <Text style={styles.videoTitle}>{loadingAnime ? "Loading anime…" : anime ? animeTitle(anime) : "Anime player"}</Text>
              <Text style={styles.videoStatus}>READY FOR AUTHORISED STREAM</Text>
              <Text style={styles.videoMessage}>{resolving ? "Finding a stream…" : "Choose an episode, then find an available stream."}</Text>
              {resolving ? <ActivityIndicator color={accent} style={{ marginTop: 12 }} /> : null}
            </View>
          )}
        </View>

        {source ? (
          <View style={styles.playbackInfo}>
            <View style={styles.liveDot} />
            <Text style={styles.playbackInfoText}>{source.providerName} · {playerStatus.toUpperCase()}</Text>
          </View>
        ) : null}
        {playerError ? <Text style={styles.errorText}>{playerError}</Text> : null}

        {source && skipTimes.length ? (
          <View style={styles.skipPanel}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionLabel}>SKIP MARKERS</Text>
              <Text style={styles.muted}>{skipMessage || skipTimes.length + " intro, ending or recap markers found"}</Text>
            </View>
            <Choice label="Skip" selected={false} onPress={skipCurrentMarker} accent={accent} />
          </View>
        ) : null}

        <View style={styles.preferenceRow}>
          <View style={{ flex: 1 }}><Text style={styles.sectionLabel}>AUTO SKIP</Text><Text style={styles.muted}>Skip detected openings, endings and recaps.</Text></View>
          <Choice label={autoSkip ? "On" : "Off"} selected={autoSkip} onPress={() => setAutoSkip((value) => !value)} accent={accent} />
        </View>
        <View style={styles.preferenceRow}>
          <View style={{ flex: 1 }}><Text style={styles.sectionLabel}>AUTOPLAY NEXT</Text><Text style={styles.muted}>Continue to the next episode automatically.</Text></View>
          <Choice label={autoNext ? "On" : "Off"} selected={autoNext} onPress={() => setAutoNext((value) => !value)} accent={accent} />
        </View>

        <View style={styles.episodeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionLabel}>NOW PLAYING</Text>
            <Text style={styles.episodeTitle}>Episode {episode}</Text>
            <Text style={styles.muted}>{anime?.episodes ? `of ${anime.episodes}` : "Episode count unavailable"}</Text>
          </View>
          <Pressable accessibilityLabel="Previous episode" disabled={episode <= 1}
            onPress={() => setEpisode((value) => Math.max(1, value - 1))}
            style={[styles.stepButton, episode <= 1 && styles.disabled]}>
            <Ionicons name="chevron-back" color="#F4EFFB" size={20} />
          </Pressable>
          <Pressable accessibilityLabel="Next episode"
            disabled={anime?.episodes != null && episode >= anime.episodes}
            onPress={() => setEpisode((value) => anime?.episodes ? Math.min(anime.episodes, value + 1) : value + 1)}
            style={[styles.stepButton, anime?.episodes != null && episode >= anime.episodes && styles.disabled]}>
            <Ionicons name="chevron-forward" color="#F4EFFB" size={20} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>AUDIO TRACKS</Text>
          <View style={styles.choices}>
            {audioTracks.length ? audioTracks.map((track, index) => (
              <Choice key={trackKey(track)} label={trackLabel(track, index)}
                selected={selectedAudio === trackKey(track)} onPress={() => selectAudioTrack(track)} accent={accent} />
            )) : <Text style={styles.muted}>Audio options appear when the stream provides selectable tracks.</Text>}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SUBTITLES</Text>
          <View style={styles.choices}>
            <Choice label="Off" selected={selectedSubtitle === null}
              onPress={() => selectSubtitleTrack(null)} accent={accent} />
            {subtitleTracks.map((track, index) => (
              <Choice key={trackKey(track)} label={trackLabel(track, index)}
                selected={selectedSubtitle === trackKey(track)} onPress={() => selectSubtitleTrack(track)} accent={accent} />
            ))}
          </View>
          {!subtitleTracks.length ? <Text style={styles.muted}>Subtitle options appear when supplied by the stream.</Text> : null}
        </View>

        <View style={styles.section}>
          <View style={styles.serverHeading}>
            <Text style={styles.sectionLabel}>AVAILABLE SERVERS</Text>
            <Text style={styles.serverCount}>{providers.length} CONNECTED</Text>
          </View>
          {providers.length ? providers.map((provider) => (
            <View key={provider.id} style={styles.serverCard}>
              <Ionicons name="server-outline" color={accent} size={20} />
              <View style={{ flex: 1 }}>
                <Text style={styles.serverName}>{provider.name}</Text>
                <Text style={styles.muted}>Authorised provider integration</Text>
              </View>
              <View style={styles.onlineDot} />
            </View>
          )) : (
            <View style={styles.emptyServer}>
              <Ionicons name="cloud-offline-outline" color="#91899F" size={22} />
              <Text style={styles.emptyTitle}>No servers connected</Text>
              <Text style={styles.muted}>Providers appear here after their official integrations and playback permissions are configured.</Text>
            </View>
          )}
        </View>

        <ManualStreamInput
          accent={accent}
          onPlay={(url, format) => {
            setPlayerError("");
            setSource({
              providerId: "user-authorised-source",
              providerName: "Your supplied source",
              url,
              format,
              audioTracks: [],
              subtitleTracks: [],
              offlineAllowed: false,
            });
          }}
        />
        <Pressable onPress={findSource} disabled={resolving || !anime}
          style={[styles.playButton, { backgroundColor: accent }, (resolving || !anime) && styles.disabled]}>
          <Ionicons name="play" color="#191326" size={17} />
          <Text style={styles.playButtonText}>{resolving ? "Finding stream…" : source ? "Find another server" : "Find available stream"}</Text>
        </Pressable>
        {source && source.offlineAllowed && source.format === "video/mp4" && source.providerId !== "tsuki-offline" ? (
          <Pressable
            onPress={async () => {
              if (!anime || downloadState === "downloading") return;
              setDownloadState("downloading");
              setPlayerError("");
              try {
                await downloadEpisode({ animeId: anime.id, animeTitle: animeTitle(anime), episodeNumber: episode, source });
                setDownloadState("saved");
              } catch (error) {
                setPlayerError(error instanceof Error ? error.message : "Could not download this episode.");
                setDownloadState("idle");
              }
            }}
            disabled={downloadState === "downloading" || downloadState === "saved"}
            style={[styles.downloadButton, { borderColor: accent }, (downloadState !== "idle") && styles.disabled]}
          >
            <Ionicons name={downloadState === "saved" ? "checkmark-circle" : "cloud-download-outline"} color={accent} size={17} />
            <Text style={[styles.downloadButtonText, { color: accent }]}>
              {downloadState === "downloading" ? "Downloading episode…" : downloadState === "saved" ? "Saved for offline viewing" : "Download episode"}
            </Text>
          </Pressable>
        ) : null}
        {source && !source.offlineAllowed ? (
          <Text style={styles.downloadHint}>Offline download is not enabled by this provider for this stream.</Text>
        ) : null}
        {source && source.offlineAllowed && source.format !== "video/mp4" ? (
          <Text style={styles.downloadHint}>This provider permits offline viewing, but this HLS/DASH stream needs a provider-specific offline package before it can be saved.</Text>
        ) : null}
        <Pressable onPress={playTestClip} style={styles.testButton}>
          <Ionicons name="flask-outline" color={accent} size={15} />
          <Text style={styles.testButtonText}>Test player with sample clip (not anime)</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/connections" as any)} style={styles.connectButton}>
          <Text style={styles.connectText}>Manage account connections</Text>
          <Ionicons name="arrow-forward" color={accent} size={15} />
        </Pressable>
        <Text style={styles.disclaimer}>Only authorised provider streams are supported. Language choices are read from the stream itself; AniList supplies catalogue metadata, not video.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { paddingTop: 56, paddingHorizontal: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  back: { flexDirection: "row", alignItems: "center", gap: 4 },
  backText: { fontSize: 11, fontWeight: "700" },
  brand: { color: "#A49BB5", fontSize: 9, letterSpacing: 2, fontWeight: "800" },
  content: { padding: 20, paddingBottom: 55 },
  videoPanel: { minHeight: 215, borderRadius: 22, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,.12)", backgroundColor: "#050509", marginTop: 18 },
  video: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#050509" },
  videoPlaceholder: { minHeight: 215, alignItems: "center", justifyContent: "center", padding: 22 },
  videoTitle: { color: "#F7F3FF", fontSize: 17, fontWeight: "800", textAlign: "center", marginTop: 12 },
  videoStatus: { color: "#C5A9FF", fontSize: 8, fontWeight: "900", letterSpacing: 1.5, marginTop: 9 },
  videoMessage: { color: "#A09AAC", fontSize: 10, lineHeight: 16, textAlign: "center", marginTop: 9 },
  playbackInfo: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 12 },
  playbackInfoText: { color: "#BDA9DE", fontSize: 9, fontWeight: "700" },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#75D7A2" },
  errorText: { color: "#E99AA9", fontSize: 10, lineHeight: 15, marginTop: 10 },
  episodeRow: { flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 23 },
  skipPanel: { flexDirection: "row", alignItems: "center", gap: 10, padding: 13, borderRadius: 14, backgroundColor: "rgba(255,255,255,.05)", marginTop: 13 },
  preferenceRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,.07)" },
  sectionLabel: { color: "#A99BC8", fontSize: 8, letterSpacing: 1.5, fontWeight: "900" },
  episodeTitle: { color: "#F7F3FF", fontSize: 18, fontWeight: "800", marginTop: 5 },
  muted: { color: "#928B9F", fontSize: 9, lineHeight: 15, marginTop: 4 },
  stepButton: { width: 39, height: 39, borderRadius: 13, backgroundColor: "#252035", alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.4 },
  section: { marginBottom: 22 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 11 },
  choice: { borderWidth: 1, borderColor: "rgba(255,255,255,.13)", borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, backgroundColor: "rgba(255,255,255,.035)" },
  choiceText: { color: "#D4CDDF", fontSize: 9, fontWeight: "700" },
  serverHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  serverCount: { color: "#928B9F", fontSize: 8, letterSpacing: 1, fontWeight: "800" },
  serverCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,.1)", marginTop: 10 },
  serverName: { color: "#F2EDFA", fontSize: 11, fontWeight: "800" },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#75D7A2" },
  emptyServer: { alignItems: "center", padding: 22, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,.17)", marginTop: 11 },
  emptyTitle: { color: "#E8E1F2", fontSize: 11, fontWeight: "800", marginTop: 10 },
  playButton: { height: 49, borderRadius: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 6 },
  playButtonText: { color: "#191326", fontSize: 11, fontWeight: "900" },
  downloadButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, padding: 14, borderRadius: 13, borderWidth: 1, marginTop: 11 },
  downloadButtonText: { fontSize: 10, fontWeight: "900" },
  downloadHint: { color: "#928B9F", fontSize: 9, lineHeight: 14, textAlign: "center", marginTop: 9 },
  testButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 13, borderRadius: 13, borderWidth: 1, borderColor: "rgba(255,255,255,.15)", marginTop: 10 },
  testButtonText: { color: "#CFC4E3", fontSize: 9, fontWeight: "700" },
  connectButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, padding: 15 },
  connectText: { color: "#D8C5FF", fontSize: 10, fontWeight: "700" },
  disclaimer: { color: "#746E80", fontSize: 8, lineHeight: 13, textAlign: "center", marginTop: 8 },
});
