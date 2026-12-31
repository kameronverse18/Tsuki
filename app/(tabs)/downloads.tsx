import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTSUKITheme } from "../theme";
import { formatBytes, listOfflineDownloads, removeOfflineDownload, type OfflineDownload } from "../streaming/downloads";

export default function DownloadsScreen() {
  const { theme } = useTSUKITheme();
  const [items, setItems] = useState<OfflineDownload[]>([]);
  const [refreshing, setRefreshing] = useState(true);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try { setItems(await listOfflineDownloads()); }
    finally { setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => {
    void refresh();
    const timer = setInterval(() => { void refresh(); }, 1200);
    return () => clearInterval(timer);
  }, [refresh]));

  const remove = (item: OfflineDownload) => {
    Alert.alert("Delete download?", `Remove Episode ${item.episodeNumber} from this device?`, [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        await removeOfflineDownload(item.id);
        await refresh();
      }},
    ]);
  };

  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={[s.brand, { color: theme.accent }]}>☾  TSUKI</Text>
      <Text style={s.title}>Downloads</Text>
      <Text style={s.subtitle}>Your anime, ready when you are.</Text>
      {items.length ? <View style={s.list}>
        <View style={s.listHeader}>
          <Text style={s.heading}>OFFLINE LIBRARY</Text>
          <Text style={s.count}>{items.length} EPISODE{items.length === 1 ? "" : "S"}</Text>
        </View>
        {items.map((item) => <View key={item.id} style={s.item}>
          <View style={[s.poster, { backgroundColor: theme.surface }]}>
            <Ionicons name="play" size={23} color={theme.accent}/>
          </View>
          <View style={s.details}>
            <Text style={s.anime} numberOfLines={1}>{item.animeTitle}</Text>
            <Text style={s.meta}>Episode {item.episodeNumber} · {formatBytes(item.bytesWritten)}{item.totalBytes > 0 ? " / " + formatBytes(item.totalBytes) : ""}</Text>
            <Text style={s.provider}>{item.status === "complete" ? "Downloaded via " + item.providerName : item.status === "downloading" ? "Downloading…" : item.error || "Download interrupted"}</Text>
            {item.status === "complete" ? (
              <Pressable onPress={() => router.push({ pathname: "/player/[id]", params: { id: String(item.animeId), episode: String(item.episodeNumber), offline: item.uri } } as any)}>
                <Text style={[s.play, { color: theme.accent }]}>PLAY OFFLINE</Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable accessibilityLabel="Delete download" onPress={() => remove(item)} style={s.delete}>
            <Ionicons name="trash-outline" size={19} color="#D98C9D"/>
          </Pressable>
        </View>)}
      </View> : <View style={s.panel}>
        <View style={[s.iconWrap, { backgroundColor: theme.surface }]}><Ionicons name="cloud-download-outline" size={32} color={theme.accent}/></View>
        <Text style={s.heading}>Your offline library</Text>
        <Text style={s.body}>{refreshing ? "Checking this device…" : "No episodes downloaded yet. Open an episode and use Download when its provider allows offline viewing."}</Text>
        <View style={s.rule}/>
        <View style={s.infoRow}><Ionicons name="shield-checkmark-outline" size={17} color={theme.accent}/><Text style={s.info}>Downloads are saved in private app storage and are playable without an internet connection.</Text></View>
      </View>}
      <Text style={s.caption}>OFFLINE VIEWING • PROVIDER SUPPORTED</Text>
    </ScrollView>
  </View>;
}
const s = StyleSheet.create({
  root: { flex: 1 }, content: { padding: 23, paddingTop: 65, paddingBottom: 120 },
  brand: { fontSize: 13, letterSpacing: 3, fontWeight: "800" },
  title: { color: "#F7F3FF", fontSize: 36, fontWeight: "700", marginTop: 35 },
  subtitle: { color: "#9691A4", fontSize: 13, marginTop: 7 },
  panel: { marginTop: 34, padding: 24, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,.12)", backgroundColor: "rgba(255,255,255,.045)", alignItems: "center" },
  iconWrap: { width: 66, height: 66, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  heading: { color: "#F0EBF8", fontSize: 13, fontWeight: "800" },
  body: { color: "#A09AAC", fontSize: 11, lineHeight: 18, textAlign: "center", marginTop: 9 },
  rule: { height: 1, alignSelf: "stretch", backgroundColor: "rgba(255,255,255,.09)", marginVertical: 20 },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  info: { flex: 1, color: "#A09AAC", fontSize: 10, lineHeight: 16 },
  caption: { color: "#6F687F", textAlign: "center", fontSize: 8, letterSpacing: 1.4, marginTop: 24 },
  list: { marginTop: 30, gap: 12 },
  listHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  count: { color: "#81798F", fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,.1)", backgroundColor: "rgba(255,255,255,.035)" },
  poster: { width: 55, height: 68, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  details: { flex: 1 },
  anime: { color: "#F0EBF8", fontSize: 11, fontWeight: "800" },
  meta: { color: "#B6AFC3", fontSize: 9, marginTop: 5 },
  provider: { color: "#81798F", fontSize: 8, marginTop: 4 },
  play: { fontSize: 8, fontWeight: "900", letterSpacing: 1, marginTop: 8 },
  delete: { padding: 8 },
});
