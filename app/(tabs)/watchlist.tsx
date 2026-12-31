import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AnimeCard } from "../components/AnimeCard";
import { fetchAnimeById, type Anime } from "../anime";
import { useTSUKITheme } from "../theme";

const LIST_KEY = "tsuki.watchlist.v1";

export default function WatchlistScreen() {
  const { theme } = useTSUKITheme();
  const [items, setItems] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(LIST_KEY);
        const ids = JSON.parse(stored || "[]") as number[];
        const results = await Promise.all(ids.map((id) => fetchAnimeById(id)));
        if (live) setItems(results.filter(Boolean) as Anime[]);
      } catch {
        if (live) setItems([]);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; };
  }, []);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={[s.brand, { color: theme.accent }]}>☾  TSUKI</Text>
        <Text style={s.title}>Watchlist</Text>
        <Text style={s.sub}>All the stories you want to watch.</Text>
        {loading ? (
          <ActivityIndicator color={theme.accent} style={{ marginTop: 35 }} />
        ) : items.length ? (
          <View style={s.grid}>
            {items.map((item) => <AnimeCard key={item.id} anime={item} compact />)}
          </View>
        ) : (
          <View style={s.panel}>
            <Ionicons name="bookmark-outline" size={32} color={theme.accent} />
            <Text style={s.heading}>Your list is waiting</Text>
            <Text style={s.body}>Open an anime title and tap Watchlist to save it here.</Text>
            <Pressable onPress={() => router.push("/explore")} style={[s.button, { backgroundColor: theme.accent }]}>
              <Text style={s.buttonText}>Explore anime</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 23, paddingTop: 65, paddingBottom: 120 },
  brand: { fontSize: 13, letterSpacing: 3, fontWeight: "800" },
  title: { color: "#F7F3FF", fontSize: 36, fontWeight: "700", marginTop: 35 },
  sub: { color: "#9691A4", fontSize: 13, marginTop: 7 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 20, marginTop: 28 },
  panel: { marginTop: 35, alignItems: "center", padding: 28, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,.12)", backgroundColor: "rgba(255,255,255,.05)" },
  heading: { color: "#EEE8F8", fontSize: 16, fontWeight: "700", marginTop: 14 },
  body: { color: "#918B9F", fontSize: 11, lineHeight: 18, textAlign: "center", marginTop: 8 },
  button: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 13, marginTop: 18 },
  buttonText: { color: "#21182F", fontSize: 10, fontWeight: "800" },
});
