import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import type { Anime } from "../anime";
import { animeTitle } from "../anime";

export function AnimeCard({ anime, onPress, compact = false }: { anime: Anime; onPress?: () => void; compact?: boolean }) {
  const title = animeTitle(anime);
  const open = onPress ?? (() => router.push({ pathname: "/anime/[id]", params: { id: String(anime.id) } }));
  return <Pressable accessibilityRole="button" accessibilityLabel={`Open ${title}`} onPress={open} style={[s.card, compact && s.compact]}>
    <View style={[s.poster, compact && s.posterCompact]}>
      {anime.coverImage?.large ? <Image source={{ uri: anime.coverImage.extraLarge || anime.coverImage.large }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : <View style={[StyleSheet.absoluteFillObject, { backgroundColor: anime.coverImage?.color || "#40366B" }]} />}
      <View style={s.score}><Text style={s.scoreText}>{anime.averageScore ? `★ ${(anime.averageScore / 10).toFixed(1)}` : "NEW"}</Text></View>
    </View>
    <Text numberOfLines={2} style={s.title}>{title}</Text>
    <Text numberOfLines={1} style={s.meta}>{anime.genres?.slice(0, 2).join("  •  ") || "Anime"}</Text>
  </Pressable>;
}
const s = StyleSheet.create({
  card: { width: 137 }, compact: { width: "48%" },
  poster: { height: 184, borderRadius: 14, overflow: "hidden", backgroundColor: "#242039", borderWidth: 1, borderColor: "rgba(255,255,255,.12)" },
  posterCompact: { height: 210 },
  score: { position: "absolute", right: 6, top: 6, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, backgroundColor: "rgba(10,8,18,.78)" },
  scoreText: { color: "#F5E8B8", fontSize: 8, fontWeight: "800" },
  title: { color: "#F1EDF8", fontSize: 11, lineHeight: 15, fontWeight: "700", marginTop: 8 },
  meta: { color: "#8D899B", fontSize: 8, marginTop: 4 }
});