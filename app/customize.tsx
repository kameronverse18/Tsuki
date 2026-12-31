import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { badges, banners, frames, themes, useTSUKITheme } from "./theme";

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <View style={s.section}><Text style={s.sectionTitle}>{title}</Text><Text style={s.sectionSub}>{subtitle}</Text>{children}</View>;
}

export default function CustomizeScreen() {
  const { customization, theme, setCustomization } = useTSUKITheme();
  const banner = banners.find((item) => item.id === customization.bannerId) ?? banners[0];
  const frame = frames.find((item) => item.id === customization.frameId) ?? frames[0];
  const badge = badges.find((item) => item.id === customization.badgeId) ?? badges[0];
  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.top}><Pressable onPress={() => router.back()} style={s.back}><Ionicons name="chevron-back" size={21} color={theme.accent}/></Pressable><View><Text style={[s.eyebrow, { color: theme.accent }]}>MAKE IT YOURS</Text><Text style={s.title}>Customization</Text></View></View>
      <Text style={s.intro}>Build a little corner of TSUKI that feels like you.</Text>
      <LinearGradient colors={banner.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.previewBanner}>
        <Text style={s.previewArt}>{banner.symbol}</Text><View style={s.previewTop}><Text style={s.previewLabel}>PROFILE BANNER PREVIEW</Text><Ionicons name="sparkles" color="#FFFFFF" size={17}/></View>
        <View style={[s.avatarRing, { borderColor: frame.color }]}><View style={s.avatar}><Ionicons name="person" size={27} color="#EDE6FF"/></View></View>
        <Text style={s.previewName}>Your TSUKI profile</Text>
        <View style={s.badgePill}><Ionicons name={badge.icon} size={13} color="#FFFFFF"/><Text style={s.badgeText}>{badge.name}</Text></View>
      </LinearGradient>

      <Section title="App themes" subtitle="Change the mood, accent and gradient across TSUKI.">
        <View style={s.themeGrid}>{themes.map((item) => <Pressable key={item.id} onPress={() => setCustomization({ themeId: item.id })} style={[s.themeOption, customization.themeId === item.id && { borderColor: item.accent, backgroundColor: item.surface }]}>
          <LinearGradient colors={item.gradient} style={s.swatch}><View style={[s.swatchDot, { backgroundColor: item.accent }]}/><View style={[s.swatchDotSmall, { backgroundColor: item.secondary }]}/></LinearGradient>
          <Text style={s.optionName}>{item.name}</Text><Text style={s.optionMeta}>{customization.themeId === item.id ? "EQUIPPED" : "TAP TO APPLY"}</Text>
        </Pressable>)}</View>
      </Section>

      <Section title="Profile banners" subtitle="Pick the artwork behind your profile identity.">
        <View style={s.cosmeticList}>{banners.map((item) => <Pressable key={item.id} onPress={() => setCustomization({ bannerId: item.id })} style={[s.cosmeticRow, customization.bannerId === item.id && { borderColor: theme.accent }]}>
          <LinearGradient colors={item.colors} style={s.bannerThumb}><Text style={s.bannerSymbol}>{item.symbol}</Text></LinearGradient><View style={s.cosmeticCopy}><Text style={s.optionName}>{item.name}</Text><Text style={s.optionMeta}>{item.rarity}</Text></View>{customization.bannerId === item.id ? <Ionicons name="checkmark-circle" color={theme.accent} size={21}/> : <Ionicons name="ellipse-outline" color="#777387" size={20}/>}
        </Pressable>)}</View>
      </Section>

      <Section title="Profile frames" subtitle="Give your avatar its own signature edge.">
        <View style={s.frameGrid}>{frames.map((item) => <Pressable key={item.id} onPress={() => setCustomization({ frameId: item.id })} style={[s.frameOption, customization.frameId === item.id && { borderColor: theme.accent }]}>
          <View style={[s.frameAvatar, { borderColor: item.color }]}><Ionicons name="person" color="#E9E2F5" size={23}/></View><Text style={s.optionName}>{item.name}</Text><Text style={s.optionMeta}>{item.rarity}</Text>
        </Pressable>)}</View>
      </Section>

      <Section title="Featured badge" subtitle="Choose the badge displayed on your profile.">
        <View style={s.cosmeticList}>{badges.map((item) => <Pressable key={item.id} onPress={() => setCustomization({ badgeId: item.id })} style={[s.badgeRow, customization.badgeId === item.id && { borderColor: theme.accent }]}>
          <View style={[s.badgeIcon, { backgroundColor: theme.surface }]}><Ionicons name={item.icon} color={theme.accent} size={20}/></View><View style={s.cosmeticCopy}><Text style={s.optionName}>{item.name}</Text><Text style={s.badgeDetail}>{item.detail}</Text><Text style={s.optionMeta}>{item.rarity}</Text></View>{customization.badgeId === item.id ? <Ionicons name="checkmark-circle" color={theme.accent} size={21}/> : <Ionicons name="ellipse-outline" color="#777387" size={20}/>}
        </Pressable>)}</View>
      </Section>
      <Text style={s.footer}>YOUR STYLE. YOUR STORY. YOUR TSUKI. ☾</Text>
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1 }, content: { padding: 22, paddingTop: 58, paddingBottom: 120 },
  top: { flexDirection: "row", alignItems: "center", gap: 13 }, back: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(255,255,255,.06)", alignItems: "center", justifyContent: "center" },
  eyebrow: { fontSize: 9, letterSpacing: 2, fontWeight: "800" }, title: { color: "#F7F3FF", fontSize: 29, fontWeight: "800", marginTop: 3 },
  intro: { color: "#A09AAC", fontSize: 12, marginTop: 13, marginBottom: 22 },
  previewBanner: { minHeight: 185, borderRadius: 23, padding: 17, alignItems: "center", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,.15)" },
  previewTop: { width: "100%", flexDirection: "row", justifyContent: "space-between" }, previewArt: { position: "absolute", right: 14, top: 5, color: "rgba(255,255,255,.2)", fontSize: 92, fontWeight: "200" }, previewLabel: { color: "rgba(255,255,255,.7)", fontSize: 8, letterSpacing: 1.5, fontWeight: "800" },
  avatarRing: { width: 68, height: 68, borderRadius: 36, borderWidth: 3, alignItems: "center", justifyContent: "center", marginTop: 15, backgroundColor: "rgba(10,10,20,.45)" },
  avatar: { width: 58, height: 58, borderRadius: 30, backgroundColor: "rgba(255,255,255,.12)", alignItems: "center", justifyContent: "center" },
  previewName: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", marginTop: 8 }, badgePill: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "rgba(8,8,18,.38)", borderRadius: 15, paddingHorizontal: 10, paddingVertical: 5, marginTop: 7 }, badgeText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
  section: { marginTop: 28 }, sectionTitle: { color: "#F5F0FF", fontSize: 17, fontWeight: "800" }, sectionSub: { color: "#9691A4", fontSize: 10, lineHeight: 15, marginTop: 5, marginBottom: 13 },
  themeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, themeOption: { width: "48%", borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,.1)", padding: 9, backgroundColor: "rgba(255,255,255,.035)" },
  swatch: { height: 52, borderRadius: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }, swatchDot: { width: 20, height: 20, borderRadius: 10 }, swatchDotSmall: { width: 11, height: 11, borderRadius: 6 },
  optionName: { color: "#F0EBF8", fontSize: 11, fontWeight: "700" }, optionMeta: { color: "#A49BB5", fontSize: 8, letterSpacing: .7, marginTop: 4 },
  cosmeticList: { gap: 9 }, cosmeticRow: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,.1)", backgroundColor: "rgba(255,255,255,.035)", gap: 11 },
  bannerThumb: { width: 58, height: 43, borderRadius: 9, alignItems: "center", justifyContent: "center" }, bannerSymbol: { color: "rgba(255,255,255,.85)", fontSize: 24 }, cosmeticCopy: { flex: 1 }, frameGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  frameOption: { width: "48%", alignItems: "center", padding: 13, borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,.1)", backgroundColor: "rgba(255,255,255,.035)" },
  frameAvatar: { width: 49, height: 49, borderRadius: 25, borderWidth: 3, backgroundColor: "rgba(255,255,255,.08)", alignItems: "center", justifyContent: "center", marginBottom: 9 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 11, borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,.1)", padding: 10, backgroundColor: "rgba(255,255,255,.035)" },
  badgeIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" }, badgeDetail: { color: "#A49BB5", fontSize: 9, marginTop: 3 },
  footer: { color: "#777187", textAlign: "center", fontSize: 8, letterSpacing: 1.5, marginTop: 32 }
});
