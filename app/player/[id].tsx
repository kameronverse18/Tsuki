import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import type { PlaybackPreferences, PlaybackSource } from "../streaming/types";

const LANGUAGE_OPTIONS = [
  { label: "Auto", value: "" },
  { label: "日本語", value: "ja" },
  { label: "English", value: "en" },
  { label: "Español", value: "es" },
  { label: "Français", value: "fr" },
  { label: "Deutsch", value: "de" },
  { label: "Português", value: "pt" },
  { label: "한국어", value: "ko" },
  { label: "中文", value: "zh" },
  { label: "العربية", value: "ar" },
  { label: "Italiano", value: "it" },
  { label: "Русский", value: "ru" },
];

function Choice({
  label,
  selected,
  onPress,
  accent,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  accent: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.choice,
        selected && { borderColor: accent, backgroundColor: accent + "20" },
      ]}
    >
      <Text style={[styles.choiceText, selected && { color: accent }]}>{label}</Text>
    </Pressable>
  );
}

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTSUKITheme();
  const [anime, setAnime] = useState<Anime | null>(null);
  const [loadingAnime, setLoadingAnime] = useState(true);
  const [episode, setEpisode] = useState(1);
  const [audioLanguage, setAudioLanguage] = useState("");
  const [subtitleLanguage, setSubtitleLanguage] = useState("");
  const [source, setSource] = useState<PlaybackSource | null>(null);
  const [resolving, setResolving] = useState(false);
  const [message, setMessage] = useState("Choose an episode and playback options.");
  const providers = useMemo(() => streamingProviders.listConfigured(), []);
  const preferences: PlaybackPreferences = useMemo(
    () => ({
      audioLanguage: audioLanguage || undefined,
      subtitleLanguage: subtitleLanguage || null,
    }),
    [audioLanguage, subtitleLanguage]
  );

  useEffect(() => {
    let live = true;
    setLoadingAnime(true);
    fetchAnimeById(Number(id))
      .then((value) => {
        if (live) setAnime(value);
      })
      .catch(() => {
        if (live) setMessage("Could not load this anime's catalogue details.");
      })
      .finally(() => {
        if (live) setLoadingAnime(false);
      });
    return () => {
      live = false;
    };
  }, [id]);

  const findSource = useCallback(async () => {
    if (!anime) return;
    setResolving(true);
    setSource(null);
    setMessage("Checking connected streaming providers…");
    try {
      const resolved = await resolveEpisodePlayback(
        {
          anilistId: anime.id,
          title: animeTitle(anime),
          episodeNumber: episode,
        },
        preferences
      );
      if (resolved) {
        setSource(resolved);
        setMessage("A provider returned an authorised playback source.");
      } else {
        setMessage(
          providers.length === 0
            ? "No streaming providers are connected yet. Add an authorised provider integration to enable playback."
            : "No connected provider has this episode in the selected language. Try Auto or another language."
        );
      }
    } catch {
      setMessage("Could not check streaming providers. Please try again.");
    } finally {
      setResolving(false);
    }
  }, [anime, episode, preferences, providers.length]);

  useEffect(() => {
    setSource(null);
  }, [episode, audioLanguage, subtitleLanguage]);

  const totalEpisodes = anime?.episodes ?? null;
  const accent = theme.accent;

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
          <Ionicons name="play-circle-outline" color={accent} size={62} />
          <Text style={styles.videoTitle}>
            {loadingAnime ? "Loading anime…" : anime ? animeTitle(anime) : "Anime player"}
          </Text>
          <Text style={styles.videoStatus}>{source ? source.providerName : "PLAYBACK NOT CONNECTED"}</Text>
          <Text style={styles.videoMessage}>{message}</Text>
          {resolving ? <ActivityIndicator color={accent} style={{ marginTop: 14 }} /> : null}
          {source ? (
            <Text style={styles.sourceNotice}>
              Source resolved ({source.format}). A native video surface will be enabled
              when the provider's playback integration is installed and validated.
            </Text>
          ) : null}
        </View>

        <View style={styles.episodeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionLabel}>NOW PLAYING</Text>
            <Text style={styles.episodeTitle}>Episode {episode}</Text>
            <Text style={styles.muted}>
              {totalEpisodes ? `of ${totalEpisodes}` : "Episode count unavailable"}
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Previous episode"
            disabled={episode <= 1}
            onPress={() => setEpisode((value) => Math.max(1, value - 1))}
            style={[styles.stepButton, episode <= 1 && styles.disabled]}
          >
            <Ionicons name="chevron-back" color="#F4EFFB" size={20} />
          </Pressable>
          <Pressable
            accessibilityLabel="Next episode"
            disabled={totalEpisodes !== null && episode >= totalEpisodes}
            onPress={() =>
              setEpisode((value) =>
                totalEpisodes ? Math.min(totalEpisodes, value + 1) : value + 1
              )
            }
            style={[
              styles.stepButton,
              totalEpisodes !== null && episode >= totalEpisodes && styles.disabled,
            ]}
          >
            <Ionicons name="chevron-forward" color="#F4EFFB" size={20} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>AUDIO LANGUAGE</Text>
          <View style={styles.choices}>
            {LANGUAGE_OPTIONS.map((item) => (
              <Choice
                key={item.value || "auto-audio"}
                label={item.label}
                selected={audioLanguage === item.value}
                onPress={() => setAudioLanguage(item.value)}
                accent={accent}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SUBTITLE LANGUAGE</Text>
          <View style={styles.choices}>
            <Choice
              label="Off"
              selected={subtitleLanguage === ""}
              onPress={() => setSubtitleLanguage("")}
              accent={accent}
            />
            {LANGUAGE_OPTIONS.filter((item) => item.value).map((item) => (
              <Choice
                key={item.value}
                label={item.label}
                selected={subtitleLanguage === item.value}
                onPress={() => setSubtitleLanguage(item.value)}
                accent={accent}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.serverHeading}>
            <Text style={styles.sectionLabel}>AVAILABLE SERVERS</Text>
            <Text style={styles.serverCount}>{providers.length} CONNECTED</Text>
          </View>
          {providers.length ? (
            providers.map((provider) => (
              <View key={provider.id} style={styles.serverCard}>
                <Ionicons name="server-outline" color={accent} size={20} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.serverName}>{provider.name}</Text>
                  <Text style={styles.muted}>Authorised provider integration</Text>
                </View>
                <View style={styles.onlineDot} />
              </View>
            ))
          ) : (
            <View style={styles.emptyServer}>
              <Ionicons name="cloud-offline-outline" color="#91899F" size={22} />
              <Text style={styles.emptyTitle}>No servers connected</Text>
              <Text style={styles.muted}>
                TSUKI will list providers here once their official playback
                integrations and permissions are configured.
              </Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={findSource}
          disabled={resolving || !anime}
          style={[styles.playButton, { backgroundColor: accent }, (resolving || !anime) && styles.disabled]}
        >
          <Ionicons name="search" color="#191326" size={17} />
          <Text style={styles.playButtonText}>
            {resolving ? "Checking servers…" : "Find available stream"}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push("/connections" as any)} style={styles.connectButton}>
          <Text style={styles.connectText}>Manage account connections</Text>
          <Ionicons name="arrow-forward" color={accent} size={15} />
        </Pressable>
        <Text style={styles.disclaimer}>
          Languages and playback options are shown only when a connected provider
          actually supplies them. AniList provides anime metadata, not video files.
        </Text>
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
  videoPanel: { minHeight: 215, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,.12)", backgroundColor: "#050509", alignItems: "center", justifyContent: "center", padding: 22, marginTop: 18 },
  videoTitle: { color: "#F7F3FF", fontSize: 17, fontWeight: "800", textAlign: "center", marginTop: 12 },
  videoStatus: { color: "#C5A9FF", fontSize: 8, fontWeight: "900", letterSpacing: 1.5, marginTop: 9 },
  videoMessage: { color: "#A09AAC", fontSize: 10, lineHeight: 16, textAlign: "center", marginTop: 9 },
  sourceNotice: { color: "#C8B5E8", fontSize: 9, textAlign: "center", marginTop: 10 },
  episodeRow: { flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 23 },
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
  connectButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, padding: 15 },
  connectText: { color: "#D8C5FF", fontSize: 10, fontWeight: "700" },
  disclaimer: { color: "#746E80", fontSize: 8, lineHeight: 13, textAlign: "center", marginTop: 8 },
});
