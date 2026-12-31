import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { useTSUKITheme } from "../theme";

const featured = [
  { title: "Your next adventure", subtitle: "Discover a new world tonight", tag: "CURATED FOR YOU" },
  { title: "Continue watching", subtitle: "Pick up where you left off", tag: "YOUR COLLECTION" }
];

const picks = [
  { title: "Violet Evergarden", genre: "Drama  •  Fantasy", color: "#71658F", mark: "V" },
  { title: "Frieren", genre: "Adventure  •  Fantasy", color: "#527D83", mark: "F" },
  { title: "Jujutsu Kaisen", genre: "Action  •  Supernatural", color: "#8B5874", mark: "呪" }
];

function GlassCard({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

export default function HomeScreen() {
  const { theme } = useTSUKITheme();
  return (
    <View style={styles.root}>
      <LinearGradient colors={theme.gradient as any} style={StyleSheet.absoluteFill} />
      <View style={styles.orbOne} />
      <View style={styles.orbTwo} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <View style={styles.brandRow}>
            <Text style={styles.moon}>☾</Text>
            <Text style={styles.brand}>TSUKI</Text>
          </View>
          <Pressable style={styles.avatar} onPress={() => router.push("/profile")}>
            <Ionicons name="person" color="#DCCEFF" size={18} />
          </Pressable>
        </View>

        <Text style={styles.eyebrow}>YOUR ANIME UNIVERSE</Text>
        <Text style={styles.heading}>Find your{ "\n" }next <Text style={styles.headingAccent}>story.</Text></Text>
        <Text style={styles.subheading}>A little escape is waiting for you.</Text>

        <Pressable onPress={() => router.push("/explore")} style={styles.search}>
          <Ionicons name="search" size={19} color="#A9A4B9" />
          <Text style={styles.searchText}>Search anime, genres, studios...</Text>
          <Ionicons name="options-outline" size={19} color="#C9B8F6" />
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Made for tonight</Text>
          <Text style={styles.sectionLink}>FEATURED</Text>
        </View>
        <Pressable onPress={() => router.push("/explore")}>
          <LinearGradient colors={["#51416F", "#29243F", "#171827"]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.hero}>
            <View style={styles.heroGlow} />
            <View style={styles.heroContent}>
              <View style={styles.pill}><View style={styles.pillDot} /><Text style={styles.pillText}>TSUKI PICKS</Text></View>
              <Text style={styles.heroTitle}>Stories that{ "\n" }stay with you.</Text>
              <Text style={styles.heroBody}>Explore worlds worth getting lost in.</Text>
              <View style={styles.cta}><Text style={styles.ctaText}>Explore anime</Text><Ionicons name="arrow-forward" color="#171322" size={15} /></View>
            </View>
            <Text style={styles.heroMoon}>☾</Text>
          </LinearGradient>
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your next watch</Text>
          <Pressable onPress={() => router.push("/explore")}><Text style={styles.sectionLink}>SEE ALL  ↗</Text></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
          {picks.map((item) => (
            <Pressable key={item.title} style={styles.animeCard} onPress={() => router.push("/explore")}>
              <LinearGradient colors={[item.color, "#171827"]} style={styles.poster}>
                <Text style={styles.posterMark}>{item.mark}</Text>
                <View style={styles.posterShade} />
                <View style={styles.posterBadge}><Ionicons name="sparkles" size={11} color="#E8DFFF" /><Text style={styles.posterBadgeText}>DISCOVER</Text></View>
              </LinearGradient>
              <Text style={styles.animeTitle}>{item.title}</Text>
              <Text style={styles.animeGenre}>{item.genre}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <GlassCard style={styles.connectCard}>
          <View style={styles.connectIcon}><Ionicons name="people-outline" color="#DCCEFF" size={21} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.connectTitle}>Make TSUKI yours</Text>
            <Text style={styles.connectBody}>Connect your anime and community accounts when you're ready.</Text>
          </View>
          <Ionicons name="chevron-forward" color="#A99BC8" size={18} />
        </GlassCard>
        <Text style={styles.footer}>☾  YOUR WORLD, YOUR STORIES.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080910" },
  content: { paddingHorizontal: 22, paddingTop: 62, paddingBottom: 115 },
  orbOne: { position: "absolute", width: 230, height: 230, borderRadius: 120, backgroundColor: "rgba(116,78,181,0.12)", top: 110, right: -130 },
  orbTwo: { position: "absolute", width: 180, height: 180, borderRadius: 100, backgroundColor: "rgba(73,113,160,0.09)", top: 510, left: -125 },
  topbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 42 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  moon: { color: "#D8C5FF", fontSize: 30, marginTop: -3 },
  brand: { color: "#F3EFFB", fontSize: 15, letterSpacing: 4, fontWeight: "800" },
  avatar: { width: 39, height: 39, borderRadius: 20, borderWidth: 1, borderColor: "rgba(222,207,255,0.25)", backgroundColor: "rgba(255,255,255,0.07)", alignItems: "center", justifyContent: "center" },
  eyebrow: { color: "#A99BC8", fontSize: 10, letterSpacing: 2.6, fontWeight: "700", marginBottom: 12 },
  heading: { color: "#F7F3FF", fontSize: 43, lineHeight: 48, fontWeight: "700", letterSpacing: -1.5 },
  headingAccent: { color: "#CBB2FF" },
  subheading: { color: "#9693A5", fontSize: 13, marginTop: 12, marginBottom: 23 },
  search: { height: 54, borderRadius: 17, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.055)", flexDirection: "row", alignItems: "center", paddingHorizontal: 15, gap: 11 },
  searchText: { flex: 1, color: "#8E8B9D", fontSize: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 31, marginBottom: 15 },
  sectionTitle: { color: "#F1EDF9", fontSize: 17, fontWeight: "700" },
  sectionLink: { color: "#BBA4E8", fontSize: 9, letterSpacing: 1.5, fontWeight: "700" },
  hero: { minHeight: 205, borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: "rgba(224,207,255,0.2)" },
  heroGlow: { position: "absolute", width: 170, height: 170, borderRadius: 90, backgroundColor: "rgba(205,177,255,0.13)", right: -30, top: 15 },
  heroContent: { padding: 20, zIndex: 2 },
  pill: { flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)" },
  pillDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#D8C3FF" },
  pillText: { color: "#E2D5F7", fontSize: 8, letterSpacing: 1.5, fontWeight: "700" },
  heroTitle: { color: "#FBF8FF", fontSize: 25, lineHeight: 29, fontWeight: "700", marginTop: 15 },
  heroBody: { color: "#C0B7D0", fontSize: 11, marginTop: 7 },
  cta: { flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "flex-start", backgroundColor: "#DCCAFF", borderRadius: 20, paddingVertical: 9, paddingHorizontal: 13, marginTop: 16 },
  ctaText: { color: "#21182F", fontSize: 10, fontWeight: "800" },
  heroMoon: { position: "absolute", right: 12, top: 36, color: "rgba(231,216,255,0.17)", fontSize: 112 },
  cards: { gap: 13, paddingRight: 20 },
  animeCard: { width: 137 },
  poster: { height: 165, borderRadius: 17, overflow: "hidden", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" },
  posterMark: { color: "rgba(255,255,255,0.72)", fontSize: 66, fontWeight: "200" },
  posterShade: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(8,8,18,0.1)" },
  posterBadge: { position: "absolute", bottom: 9, left: 9, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(12,12,22,0.55)", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  posterBadgeText: { color: "#E8DFFF", fontSize: 7, letterSpacing: 0.7, fontWeight: "700" },
  animeTitle: { color: "#F1EDF8", fontSize: 12, fontWeight: "700", marginTop: 9 },
  animeGenre: { color: "#8D899B", fontSize: 9, marginTop: 4 },
  glass: { borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.055)", borderRadius: 19 },
  connectCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, marginTop: 29 },
  connectIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: "rgba(192,165,255,0.13)", alignItems: "center", justifyContent: "center" },
  connectTitle: { color: "#EDE7F7", fontSize: 12, fontWeight: "700" },
  connectBody: { color: "#9994A7", fontSize: 9, lineHeight: 14, marginTop: 4 },
  footer: { textAlign: "center", color: "#615C70", fontSize: 8, letterSpacing: 2, marginTop: 28 }
});