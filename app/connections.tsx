import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import {
  CodeChallengeMethod,
  ResponseType,
  exchangeCodeAsync,
  makeRedirectUri,
  useAuthRequest,
} from "expo-auth-session";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useTSUKITheme } from "./theme";
import { syncMyAnimeList } from "./streaming/malSync";

WebBrowser.maybeCompleteAuthSession();

const DISCORD_DISCOVERY = {
  authorizationEndpoint: "https://discord.com/oauth2/authorize",
  tokenEndpoint: "https://discord.com/api/oauth2/token",
};
const MAL_DISCOVERY = {
  authorizationEndpoint: "https://myanimelist.net/v1/oauth2/authorize",
  tokenEndpoint: "https://myanimelist.net/v1/oauth2/token",
};
const REDIRECT = makeRedirectUri({ scheme: "tsuki", path: "oauth" });
const extra = Constants.expoConfig?.extra ?? {};
const DISCORD_CLIENT_ID = String(extra.discordClientId ?? "");
const MAL_CLIENT_ID = String(extra.malClientId ?? "");

type Account = { connected: boolean; username: string };

export default function ConnectionsScreen() {
  const { theme } = useTSUKITheme();
  const [discord, setDiscord] = useState<Account>({ connected: false, username: "" });
  const [mal, setMal] = useState<Account>({ connected: false, username: "" });
  const [busy, setBusy] = useState<"discord" | "mal" | "sync" | "">("");

  const [discordRequest, discordResponse, discordPrompt] = useAuthRequest({
    clientId: DISCORD_CLIENT_ID,
    redirectUri: REDIRECT,
    responseType: ResponseType.Code,
    scopes: ["identify"],
    usePKCE: true,
    codeChallengeMethod: CodeChallengeMethod.S256,
  }, DISCORD_DISCOVERY);

  const [malRequest, malResponse, malPrompt] = useAuthRequest({
    clientId: MAL_CLIENT_ID,
    redirectUri: REDIRECT,
    responseType: ResponseType.Code,
    scopes: [],
    usePKCE: true,
    codeChallengeMethod: CodeChallengeMethod.S256,
  }, MAL_DISCOVERY);

  useEffect(() => {
    let active = true;
    (async () => {
      const [discordToken, discordName, malToken, malName] = await Promise.all([
        SecureStore.getItemAsync("tsuki.discord.token"),
        AsyncStorage.getItem("tsuki.discord.username"),
        SecureStore.getItemAsync("tsuki.mal.token"),
        AsyncStorage.getItem("tsuki.mal.username"),
      ]);
      if (!active) return;
      setDiscord({ connected: !!discordToken, username: discordName ?? "" });
      setMal({ connected: !!malToken, username: malName ?? "" });
    })().catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (discordResponse?.type !== "success" || !DISCORD_CLIENT_ID) return;
    const verifier = discordRequest?.codeVerifier;
    if (!verifier) return;
    let active = true;
    (async () => {
      setBusy("discord");
      try {
        const token = await exchangeCodeAsync({
          clientId: DISCORD_CLIENT_ID,
          code: discordResponse.params.code ?? "",
          redirectUri: REDIRECT,
          extraParams: { code_verifier: verifier },
        }, DISCORD_DISCOVERY);
        if (!token.accessToken) throw new Error("Discord did not return an access token.");
        const profileResponse = await fetch("https://discord.com/api/users/@me", {
          headers: { Authorization: `Bearer ${token.accessToken}` },
        });
        if (!profileResponse.ok) throw new Error("Could not read your Discord profile.");
        const profile = await profileResponse.json();
        const username = String(profile.global_name || profile.username || "Discord user");
        await SecureStore.setItemAsync("tsuki.discord.token", token.accessToken);
        await AsyncStorage.setItem("tsuki.discord.username", username);
        if (active) setDiscord({ connected: true, username });
      } catch (error) {
        Alert.alert("Discord sign-in failed", error instanceof Error ? error.message : "Please try again.");
      } finally {
        if (active) setBusy("");
      }
    })();
    return () => { active = false; };
  }, [discordResponse, discordRequest?.codeVerifier]);

  useEffect(() => {
    if (malResponse?.type !== "success" || !MAL_CLIENT_ID) return;
    const verifier = malRequest?.codeVerifier;
    if (!verifier) return;
    let active = true;
    (async () => {
      setBusy("mal");
      try {
        const token = await exchangeCodeAsync({
          clientId: MAL_CLIENT_ID,
          code: malResponse.params.code ?? "",
          redirectUri: REDIRECT,
          extraParams: { code_verifier: verifier },
        }, MAL_DISCOVERY);
        if (!token.accessToken) throw new Error("MyAnimeList did not return an access token.");
        const profileResponse = await fetch("https://api.myanimelist.net/v2/users/@me", {
          headers: { Authorization: `Bearer ${token.accessToken}` },
        });
        if (!profileResponse.ok) throw new Error("Could not read your MyAnimeList profile.");
        const profile = await profileResponse.json();
        const username = String(profile.name || "MyAnimeList user");
        await SecureStore.setItemAsync("tsuki.mal.token", token.accessToken);
        await AsyncStorage.setItem("tsuki.mal.username", username);
        if (active) setMal({ connected: true, username });
      } catch (error) {
        Alert.alert("MyAnimeList sign-in failed", error instanceof Error ? error.message : "Please try again.");
      } finally {
        if (active) setBusy("");
      }
    })();
    return () => { active = false; };
  }, [malResponse, malRequest?.codeVerifier]);

  const syncMal = async () => {
    const token = await SecureStore.getItemAsync("tsuki.mal.token");
    if (!token) { Alert.alert("MyAnimeList not connected", "Connect your account first."); return; }
    setBusy("sync");
    try {
      const result = await syncMyAnimeList(token);
      Alert.alert("MyAnimeList synced", result.imported ? `Added ${result.imported} new titles to your TSUKI watchlist.` : `Your TSUKI watchlist is already up to date. ${result.total} MAL titles checked.`);
    } catch (error) {
      Alert.alert("Sync failed", error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(""); }
  };

  const disconnect = async (which: "discord" | "mal") => {
    await SecureStore.deleteItemAsync(`tsuki.${which}.token`);
    await AsyncStorage.removeItem(`tsuki.${which}.username`);
    if (which === "discord") setDiscord({ connected: false, username: "" });
    else setMal({ connected: false, username: "" });
  };

  const accountCard = (
    which: "discord" | "mal",
    account: Account,
    configured: boolean,
    title: string,
    description: string,
    icon: "logo-discord" | "list-outline",
    connect: () => Promise<unknown>
  ) => (
    <View style={s.card}>
      <View style={s.row}>
        <Ionicons name={icon} size={25} color="#C7B5FF" />
        <View style={s.flex}>
          <Text style={s.name}>{title}</Text>
          <Text style={s.desc}>{account.connected ? `Connected as ${account.username}` : description}</Text>
        </View>
        <View style={[s.dot, { backgroundColor: account.connected ? "#79D7A5" : "#807A91" }]} />
      </View>
      {!configured ? (
        <Text style={s.setup}>OAuth is not configured in this build yet.</Text>
      ) : account.connected ? (
        <Pressable onPress={() => disconnect(which)}>
          <Text style={s.disconnect}>Disconnect {title}</Text>
        </Pressable>
      ) : (
        <Pressable
          disabled={busy !== "" || (which === "discord" ? !discordRequest : !malRequest)}
          onPress={() => { void connect(); }}
          style={[s.button, { backgroundColor: theme.accent, opacity: busy !== "" ? 0.5 : 1 }]}
        >
          <Text style={s.buttonText}>{busy === which ? "Connecting…" : `Continue with ${title}`}</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={s.content}>
        <Pressable onPress={() => router.back()} style={s.back}>
          <Ionicons name="chevron-back" color={theme.accent} size={22} />
          <Text style={s.backText}>Profile</Text>
        </Pressable>
        <Text style={[s.eyebrow, { color: theme.accent }]}>ACCOUNT LINKS</Text>
        <Text style={s.title}>Connections</Text>
        <Text style={s.intro}>Link your accounts with their official sign-in pages. No passwords or account IDs are entered into TSUKI.</Text>
        {accountCard("discord", discord, !!DISCORD_CLIENT_ID, "Discord", "Link your community profile.", "logo-discord", discordPrompt)}
        {accountCard("mal", mal, !!MAL_CLIENT_ID, "MyAnimeList", "Sync your anime profile.", "list-outline", malPrompt)}
        {mal.connected ? <Pressable disabled={busy !== ""} onPress={() => { void syncMal(); }} style={[s.button, { backgroundColor: theme.surface, opacity: busy === "sync" ? 0.55 : 1 }]}><Text style={[s.buttonText, { color: theme.accent }]}>{busy === "sync" ? "Syncing your list…" : "Sync MyAnimeList watchlist"}</Text></Pressable> : null}
        <Text style={s.hint}>OAuth redirect URI for provider setup: {REDIRECT}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 22, paddingTop: 60, paddingBottom: 100 },
  back: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 28 },
  backText: { color: "#D8CDEA", fontSize: 12 },
  eyebrow: { fontSize: 9, letterSpacing: 2, fontWeight: "800" },
  title: { color: "#F7F3FF", fontSize: 34, fontWeight: "800", marginTop: 8 },
  intro: { color: "#A09AAC", fontSize: 12, lineHeight: 18, marginTop: 8, marginBottom: 22 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,.12)", backgroundColor: "rgba(255,255,255,.045)", marginBottom: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  flex: { flex: 1 },
  name: { color: "#F2EDFA", fontSize: 14, fontWeight: "800" },
  desc: { color: "#A09AAC", fontSize: 10, lineHeight: 15, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  setup: { color: "#D7B987", fontSize: 10, lineHeight: 15, marginTop: 15 },
  button: { height: 45, borderRadius: 13, alignItems: "center", justifyContent: "center", marginTop: 15 },
  buttonText: { color: "#1A1426", fontSize: 11, fontWeight: "800" },
  disconnect: { color: "#D99AA8", fontSize: 10, textAlign: "center", marginTop: 15 },
  hint: { color: "#817A90", fontSize: 9, lineHeight: 15, marginTop: 16 },
});
