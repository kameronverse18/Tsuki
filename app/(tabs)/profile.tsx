import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { badges, banners, frames, useTSUKITheme } from "../theme";

export default function ProfileScreen() {
  const { customization, theme } = useTSUKITheme();
  const banner = banners.find((item) => item.id === customization.bannerId) ?? banners[0];
  const frame = frames.find((item) => item.id === customization.frameId) ?? frames[0];
  const badge = badges.find((item) => item.id === customization.badgeId) ?? badges[0];
  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={[s.brand, { color: theme.accent }]}>☾  TSUKI</Text>
      <Text style={s.title}>Profile</Text>
      <LinearGradient colors={banner.colors} style={s.profileBanner}>
        <Text style={s.bannerArt}>{banner.symbol}</Text><Text style={s.bannerLabel}>YOUR ANIME IDENTITY</Text>
        <View style={[s.avatar, { borderColor: frame.color }]}><Ionicons name="person" size={32} color="#E9E0FF"/></View>
        <Text style={s.name}>Your TSUKI profile</Text>
        <View style={s.badge}><Ionicons name={badge.icon} size={13} color="#FFFFFF"/><Text style={s.badgeText}>{badge.name}</Text></View>
      </LinearGradient>
      <Pressable onPress={() => router.push("/customize" as any)} style={[s.customize, { backgroundColor: theme.accent }]}>
        <Ionicons name="color-palette" size={18} color="#171322"/><Text style={s.customizeText}>Customize your TSUKI</Text><Ionicons name="arrow-forward" size={17} color="#171322"/>
      </Pressable>
      <View style={s.panel}>
        <Pressable onPress={() => router.push("/connections" as any)} style={s.row}><Ionicons name="logo-discord" size={21} color={theme.accent}/><View style={s.copy}><Text style={s.heading}>Discord</Text><Text style={s.body}>Connect your community account</Text></View><Ionicons name="chevron-forward" size={17} color={theme.accent}/></Pressable>
        <View style={s.line}/>
        <Pressable onPress={() => router.push("/connections" as any)} style={s.row}><Ionicons name="list-outline" size={21} color={theme.accent}/><View style={s.copy}><Text style={s.heading}>MyAnimeList</Text><Text style={s.body}>Sync your anime collection</Text></View><Ionicons name="chevron-forward" size={17} color={theme.accent}/></Pressable>
      </View>
      <View style={s.panel}>
        <Pressable onPress={() => router.push("/backup" as any)} style={s.row}><Ionicons name="cloud-upload-outline" size={21} color={theme.accent}/><View style={s.copy}><Text style={s.heading}>Backup & restore</Text><Text style={s.body}>Export or restore your TSUKI library and settings</Text></View><Ionicons name="chevron-forward" size={17} color={theme.accent}/></Pressable>
      </View>
      <Text style={s.note}>Your selected theme and cosmetics are saved on this device.</Text>
    </ScrollView>
  </View>;
}
const s = StyleSheet.create({
  root: { flex: 1 }, content: { padding: 23, paddingTop: 65, paddingBottom: 120 }, brand: { fontSize: 13, letterSpacing: 3, fontWeight: "800" },
  title: { color: "#F7F3FF", fontSize: 36, fontWeight: "700", marginTop: 25 },
  profileBanner: { minHeight: 205, borderRadius: 22, marginTop: 25, padding: 16, alignItems: "center", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,.14)" },
  bannerLabel: { alignSelf: "flex-start", color: "rgba(255,255,255,.7)", fontSize: 8, letterSpacing: 1.5, fontWeight: "800" }, bannerArt: { position: "absolute", right: 18, top: 10, color: "rgba(255,255,255,.22)", fontSize: 86, fontWeight: "200" },
  avatar: { width: 78, height: 78, borderRadius: 40, borderWidth: 3, backgroundColor: "rgba(12,12,25,.48)", alignItems: "center", justifyContent: "center", marginTop: 16 },
  name: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginTop: 9 }, badge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(8,8,18,.4)", borderRadius: 15, paddingHorizontal: 10, paddingVertical: 5, marginTop: 8 }, badgeText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
  customize: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 15, borderRadius: 16, marginTop: 17 }, customizeText: { color: "#171322", fontSize: 12, fontWeight: "800", flex: 1 },
  panel: { marginTop: 22, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,.12)", backgroundColor: "rgba(255,255,255,.05)" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }, copy: { flex: 1 }, heading: { color: "#EEE8F8", fontSize: 12, fontWeight: "700" }, body: { color: "#918B9F", fontSize: 10, marginTop: 4 }, status: { color: "#BBA4E8", fontSize: 7, letterSpacing: .6 },
  line: { height: 1, backgroundColor: "rgba(255,255,255,.08)", marginVertical: 10 }, note: { color: "#777187", textAlign: "center", fontSize: 9, marginTop: 17 }
});
