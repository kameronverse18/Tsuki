import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTSUKITheme } from "../theme";

export default function DownloadsScreen() {
  const { theme } = useTSUKITheme();
  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={[s.brand, { color: theme.accent }]}>☾  TSUKI</Text>
      <Text style={s.title}>Downloads</Text>
      <Text style={s.subtitle}>Your anime, ready when you are.</Text>
      <View style={s.panel}>
        <View style={[s.iconWrap, { backgroundColor: theme.surface }]}><Ionicons name="cloud-download-outline" size={32} color={theme.accent}/></View>
        <Text style={s.heading}>Your offline library</Text>
        <Text style={s.body}>No downloads yet. When TSUKI connects to an authorised streaming provider that supports offline viewing, eligible episodes will appear here.</Text>
        <View style={s.rule}/>
        <View style={s.infoRow}><Ionicons name="shield-checkmark-outline" size={17} color={theme.accent}/><Text style={s.info}>Downloads will only be offered where the provider and its licence allow them.</Text></View>
      </View>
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
  heading: { color: "#F0EBF8", fontSize: 17, fontWeight: "800", marginTop: 17 },
  body: { color: "#A09AAC", fontSize: 11, lineHeight: 18, textAlign: "center", marginTop: 9 },
  rule: { height: 1, alignSelf: "stretch", backgroundColor: "rgba(255,255,255,.09)", marginVertical: 20 },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  info: { flex: 1, color: "#A09AAC", fontSize: 10, lineHeight: 16 },
  caption: { color: "#6F687F", textAlign: "center", fontSize: 8, letterSpacing: 1.4, marginTop: 24 }
});