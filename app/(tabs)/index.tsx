import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTSUKITheme } from "../theme";
import { fetchAnime, fetchAnimeById, currentSeason, type Anime } from "../anime";
import { AnimeCard } from "../components/AnimeCard";
import { getWatchProgress } from "../streaming/progress";

export default function HomeScreen() {
  const { theme } = useTSUKITheme();
  const [trending, setTrending] = useState<Anime[]>([]);
  const [popular, setPopular] = useState<Anime[]>([]);
  const [seasonal, setSeasonal] = useState<Anime[]>([]);
  const [continueWatching, setContinueWatching] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const season = currentSeason();
        const results = await Promise.all([
          fetchAnime({ sort: "TRENDING_DESC", perPage: 12 }),
          fetchAnime({ sort: "POPULARITY_DESC", perPage: 12 }),
          fetchAnime({ sort: "POPULARITY_DESC", perPage: 12, season: season.season, seasonYear: season.seasonYear })
        ]);
        if (active) { setTrending(results[0]); setPopular(results[1]); setSeasonal(results[2]); setError(false); }
        try {
          const progress = await getWatchProgress();
          const ids = Array.from(new Set(progress.filter((item) => item.position > 30).map((item) => item.animeId))).slice(0, 10);
          const recent = await Promise.all(ids.map((animeId) => fetchAnimeById(animeId)));
          if (active) setContinueWatching(recent.filter(Boolean) as Anime[]);
        } catch { if (active) setContinueWatching([]); }
      } catch { if (active) setError(true); }
      finally { if (active) setLoading(false); }
    };
    load();
    return () => { active = false; };
  }, []);

  const shelf = (title: string, data: Anime[]) => <View style={styles.shelf}>
    <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text><Pressable onPress={() => router.push("/explore")}><Text style={[styles.sectionLink, { color: theme.accent }]}>SEE ALL ↗</Text></Pressable></View>
    {data.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>{data.map(item => <AnimeCard key={item.id} anime={item} onPress={() => router.push({ pathname: "/anime/[id]", params: { id: String(item.id) } })} />)}</ScrollView> : null}
  </View>;

  return <View style={styles.root}>
    <LinearGradient colors={theme.gradient as any} style={StyleSheet.absoluteFill} />
    <View style={styles.orbOne} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topbar}><View style={styles.brandRow}><Text style={styles.moon}>☾</Text><Text style={styles.brand}>TSUKI</Text></View><Pressable style={styles.avatar} onPress={() => router.push("/profile")}><Ionicons name="person" color="#DCCEFF" size={18}/></Pressable></View>
      <Text style={styles.eyebrow}>YOUR ANIME UNIVERSE</Text>
      <Text style={styles.heading}>Find your{"\n"}next <Text style={styles.headingAccent}>story.</Text></Text>
      <Text style={styles.subheading}>Discover what's worth watching right now.</Text>
      <Pressable onPress={() => router.push("/explore")} style={styles.search}><Ionicons name="search" size={19} color="#A9A4B9"/><Text style={styles.searchText}>Search anime, genres, studios...</Text><Ionicons name="options-outline" size={19} color="#C9B8F6"/></Pressable>
      <Pressable onPress={() => router.push("/explore")} style={styles.heroWrap}>
        <LinearGradient colors={["#51416F", "#29243F", "#171827"]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.hero}>
          <View style={styles.pill}><View style={styles.pillDot}/><Text style={styles.pillText}>LIVE ANIME CATALOGUE</Text></View>
          <Text style={styles.heroTitle}>A universe of{"\n"}stories awaits.</Text>
          <Text style={styles.heroBody}>Trending, classics and new-season discoveries.</Text>
          <View style={styles.cta}><Text style={styles.ctaText}>Explore anime</Text><Ionicons name="arrow-forward" color="#171322" size={15}/></View>
          <Text style={styles.heroMoon}>☾</Text>
        </LinearGradient>
      </Pressable>
      {loading ? <View style={styles.loading}><ActivityIndicator color={theme.accent}/><Text style={styles.loadingText}>Finding your next favourite...</Text></View> : null}
      {error ? <View style={styles.message}><Ionicons name="cloud-offline-outline" size={20} color={theme.accent}/><Text style={styles.messageText}>Couldn't reach AniList just now. Check your connection and reopen TSUKI.</Text></View> : null}
      {shelf("Continue watching", continueWatching)}
      {shelf("Trending now", trending)}
      {shelf("Popular anime", popular)}
      {shelf("This season", seasonal)}
      <Text style={styles.footer}>CATALOGUE DATA BY ANILIST • ☾</Text>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080910" }, content: { paddingHorizontal: 22, paddingTop: 62, paddingBottom: 120 },
  orbOne: { position: "absolute", width: 230, height: 230, borderRadius: 120, backgroundColor: "rgba(116,78,181,0.12)", top: 110, right: -130 },
  topbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 40 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 }, moon: { color: "#D8C5FF", fontSize: 30, marginTop: -3 },
  brand: { color: "#F3EFFB", fontSize: 15, letterSpacing: 4, fontWeight: "800" },
  avatar: { width: 39, height: 39, borderRadius: 20, borderWidth: 1, borderColor: "rgba(222,207,255,0.25)", backgroundColor: "rgba(255,255,255,0.07)", alignItems: "center", justifyContent: "center" },
  eyebrow: { color: "#A99BC8", fontSize: 10, letterSpacing: 2.6, fontWeight: "700", marginBottom: 12 },
  heading: { color: "#F7F3FF", fontSize: 43, lineHeight: 48, fontWeight: "700", letterSpacing: -1.5 }, headingAccent: { color: "#CBB2FF" },
  subheading: { color: "#9693A5", fontSize: 13, marginTop: 12, marginBottom: 23 },
  search: { height: 54, borderRadius: 17, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.055)", flexDirection: "row", alignItems: "center", paddingHorizontal: 15, gap: 11 },
  searchText: { flex: 1, color: "#8E8B9D", fontSize: 12 },
  heroWrap: { marginTop: 26 }, hero: { minHeight: 190, borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: "rgba(224,207,255,0.2)", padding: 20 },
  pill: { flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)" },
  pillDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#D8C3FF" }, pillText: { color: "#E2D5F7", fontSize: 8, letterSpacing: 1.5, fontWeight: "700" },
  heroTitle: { color: "#FBF8FF", fontSize: 25, lineHeight: 29, fontWeight: "700", marginTop: 14 }, heroBody: { color: "#C0B7D0", fontSize: 11, marginTop: 7 },
  cta: { flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "flex-start", backgroundColor: "#DCCAFF", borderRadius: 20, paddingVertical: 9, paddingHorizontal: 13, marginTop: 14 },
  ctaText: { color: "#21182F", fontSize: 10, fontWeight: "800" }, heroMoon: { position: "absolute", right: 12, top: 32, color: "rgba(231,216,255,0.17)", fontSize: 112 },
  loading: { alignItems: "center", gap: 9, padding: 25 }, loadingText: { color: "#A09AAC", fontSize: 10 },
  message: { flexDirection: "row", gap: 10, alignItems: "center", padding: 14, marginTop: 22, borderRadius: 14, backgroundColor: "rgba(255,255,255,.05)" }, messageText: { color: "#A09AAC", fontSize: 10, flex: 1, lineHeight: 15 },
  shelf: { marginTop: 28 }, sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { color: "#F1EDF9", fontSize: 17, fontWeight: "700" }, sectionLink: { fontSize: 9, letterSpacing: 1.3, fontWeight: "700" },
  cards: { gap: 13, paddingRight: 20 }, footer: { textAlign: "center", color: "#615C70", fontSize: 8, letterSpacing: 1.4, marginTop: 32 }
});
